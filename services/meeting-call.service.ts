import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  CALL_TIMEOUT_MS,
  firstName,
  NOTIFICATION_TYPES,
  REALTIME_EVENTS,
} from "@/lib/notification-types";
import { emitToUser } from "@/lib/realtime-emit";
import {
  asNumber,
  asString,
  ensureMeetingCallInvitationsTable,
  insertRow,
} from "@/lib/schema";
import {
  assertCanStartMeeting,
  assertMeetingParticipantOrOrganizer,
  getMeetingRow,
  listActiveRoomParticipants,
  listMeetingParticipants,
  mapMeeting,
} from "@/services/meeting.service";
import { createNotification } from "@/services/notification.service";
import { getProjectRow } from "@/services/project.service";
import { getPublicUserById } from "@/services/user.service";
import { getWorkspaceById } from "@/services/workspace.service";

export type MeetingCallRecord = {
  meeting_call_id: number;
  meeting_id: number;
  caller_user_id: number;
  callee_user_id: number;
  status: string;
  created_at: string | null;
  expires_at: string | null;
};

function mapCall(row: RowDataPacket): MeetingCallRecord {
  return {
    meeting_call_id: asNumber(row.meeting_call_id),
    meeting_id: asNumber(row.meeting_id),
    caller_user_id: asNumber(row.caller_user_id),
    callee_user_id: asNumber(row.callee_user_id),
    status: asString(row.status, "ringing"),
    created_at: row.created_at ? asString(row.created_at) : null,
    expires_at: row.expires_at ? asString(row.expires_at) : null,
  };
}

async function loadCallContext(meetingId: number) {
  const meetingRow = await getMeetingRow(meetingId);
  const meeting = await mapMeeting(meetingRow);
  const project = await getProjectRow(asNumber(meetingRow.project_id));
  const workspace = await getWorkspaceById(asNumber(project.workspace_id));
  return {
    meetingId,
    meetingTitle: meeting.title,
    workspaceId: workspace.workspace_id,
    workspaceName: workspace.name,
    projectId: asNumber(meetingRow.project_id),
    status: meeting.status,
  };
}

export async function expireStaleCalls() {
  await ensureMeetingCallInvitationsTable();
  const [stale] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_call_invitations
     WHERE status = 'ringing' AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP`
  );
  for (const row of stale) {
    await markCallMissedInternal(mapCall(row));
  }
}

async function markCallMissedInternal(call: MeetingCallRecord) {
  const [result] = await getPool().execute<ResultSetHeader>(
    `UPDATE meeting_call_invitations
     SET status = 'missed', responded_at = CURRENT_TIMESTAMP
     WHERE meeting_call_id = ? AND status = 'ringing'`,
    [call.meeting_call_id]
  );
  if (!result.affectedRows) return;
  const ctx = await loadCallContext(call.meeting_id);
  const caller = await getPublicUserById(call.caller_user_id);
  const meetingActive = !/past|completed|cancelled/i.test(ctx.status);
  await createNotification({
    userId: call.callee_user_id,
    actorUserId: call.caller_user_id,
    type: NOTIFICATION_TYPES.meetingMissedCall,
    title: `Missed meeting call from ${firstName(caller.full_name)}`,
    message: `${ctx.meetingTitle} · ${ctx.workspaceName}`,
    workspaceId: ctx.workspaceId,
    projectId: ctx.projectId,
    meetingId: call.meeting_id,
    link: meetingActive ? `/meetings/${call.meeting_id}/room` : `/meetings/${call.meeting_id}`,
  });
  await emitToUser(call.callee_user_id, REALTIME_EVENTS.meetingCallCancelled, {
    meeting_call_id: call.meeting_call_id,
    meeting_id: call.meeting_id,
    status: "missed",
  });
  await emitToUser(call.caller_user_id, REALTIME_EVENTS.meetingCallStatus, {
    meeting_id: call.meeting_id,
    user_id: call.callee_user_id,
    status: "missed",
  });
}

export async function startMeetingCall(meetingId: number, callerUserId: number) {
  await ensureMeetingCallInvitationsTable();
  await expireStaleCalls();
  await assertCanStartMeeting(meetingId, callerUserId);
  const ctx = await loadCallContext(meetingId);
  const caller = await getPublicUserById(callerUserId);
  const participants = await listMeetingParticipants(meetingId);
  const activeUserIds = new Set(
    (await listActiveRoomParticipants(meetingId)).map((item) => item.user_id)
  );
  const targets = participants.filter(
    (item) =>
      item.user_id !== callerUserId && !activeUserIds.has(item.user_id)
  );
  const calls: MeetingCallRecord[] = [];
  const expires = new Date(Date.now() + CALL_TIMEOUT_MS);

  await getPool().execute(
    `UPDATE meeting_call_invitations
     SET status = 'cancelled', responded_at = CURRENT_TIMESTAMP
     WHERE meeting_id = ? AND status = 'ringing'`,
    [meetingId]
  );

  for (const participant of targets) {
    const id = await insertRow("meeting_call_invitations", {
      meeting_id: meetingId,
      caller_user_id: callerUserId,
      callee_user_id: participant.user_id,
      status: "ringing",
      expires_at: expires,
    });
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT * FROM meeting_call_invitations WHERE meeting_call_id = ? LIMIT 1`,
      [id]
    );
    const call = mapCall(rows[0]);
    calls.push(call);
    const payload = {
      meeting_call_id: call.meeting_call_id,
      meeting_id: meetingId,
      meeting_title: ctx.meetingTitle,
      workspace_id: ctx.workspaceId,
      workspace_name: ctx.workspaceName,
      expires_at: call.expires_at,
      timeout_ms: CALL_TIMEOUT_MS,
      caller: {
        user_id: caller.user_id,
        full_name: caller.full_name,
        profile_image: caller.profile_image,
      },
    };
    await emitToUser(participant.user_id, REALTIME_EVENTS.meetingCall, payload);
    await emitToUser(callerUserId, REALTIME_EVENTS.meetingCallStatus, {
      meeting_id: meetingId,
      user_id: participant.user_id,
      status: "calling",
    });
  }
  return { calls, timeout_ms: CALL_TIMEOUT_MS };
}

export async function listIncomingCalls(userId: number) {
  await expireStaleCalls();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_call_invitations
     WHERE callee_user_id = ? AND status = 'ringing'
     ORDER BY meeting_call_id DESC`,
    [userId]
  );
  const incoming = [];
  for (const row of rows) {
    const call = mapCall(row);
    const ctx = await loadCallContext(call.meeting_id);
    const caller = await getPublicUserById(call.caller_user_id);
    incoming.push({
      meeting_call_id: call.meeting_call_id,
      meeting_id: call.meeting_id,
      meeting_title: ctx.meetingTitle,
      workspace_id: ctx.workspaceId,
      workspace_name: ctx.workspaceName,
      expires_at: call.expires_at,
      timeout_ms: CALL_TIMEOUT_MS,
      caller: {
        user_id: caller.user_id,
        full_name: caller.full_name,
        profile_image: caller.profile_image,
      },
    });
  }
  return incoming;
}

export async function joinMeetingCall(callId: number, userId: number) {
  await expireStaleCalls();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_call_invitations WHERE meeting_call_id = ? LIMIT 1`,
    [callId]
  );
  const row = rows[0];
  if (!row) throw new HttpError(404, "Call invitation not found");
  const call = mapCall(row);
  if (call.callee_user_id !== userId) {
    throw new HttpError(403, "This call is not for you");
  }
  await assertMeetingParticipantOrOrganizer(call.meeting_id, userId);
  if (call.status !== "ringing" && call.status !== "joined") {
    throw new HttpError(409, "This call is no longer available");
  }
  if (call.status === "ringing") {
    await getPool().execute(
      `UPDATE meeting_call_invitations
       SET status = 'joined', responded_at = CURRENT_TIMESTAMP
       WHERE meeting_call_id = ? AND status = 'ringing'`,
      [callId]
    );
  }
  await emitToUser(call.caller_user_id, REALTIME_EVENTS.meetingCallAccepted, {
    meeting_id: call.meeting_id,
    user_id: userId,
    status: "joined",
  });
  await emitToUser(call.caller_user_id, REALTIME_EVENTS.meetingCallStatus, {
    meeting_id: call.meeting_id,
    user_id: userId,
    status: "joined",
  });
  return { meeting_id: call.meeting_id, meeting_call_id: callId };
}

export async function declineMeetingCall(callId: number, userId: number) {
  await expireStaleCalls();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_call_invitations WHERE meeting_call_id = ? LIMIT 1`,
    [callId]
  );
  const row = rows[0];
  if (!row) throw new HttpError(404, "Call invitation not found");
  const call = mapCall(row);
  if (call.callee_user_id !== userId) {
    throw new HttpError(403, "This call is not for you");
  }
  if (call.status !== "ringing") {
    throw new HttpError(409, "This call is no longer ringing");
  }
  await getPool().execute(
    `UPDATE meeting_call_invitations
     SET status = 'declined', responded_at = CURRENT_TIMESTAMP
     WHERE meeting_call_id = ? AND status = 'ringing'`,
    [callId]
  );
  await emitToUser(call.caller_user_id, REALTIME_EVENTS.meetingCallDeclined, {
    meeting_id: call.meeting_id,
    user_id: userId,
    status: "declined",
  });
  await emitToUser(call.caller_user_id, REALTIME_EVENTS.meetingCallStatus, {
    meeting_id: call.meeting_id,
    user_id: userId,
    status: "declined",
  });
  return { meeting_id: call.meeting_id, status: "declined" };
}

export async function markMeetingCallMissed(callId: number, userId: number) {
  await expireStaleCalls();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_call_invitations WHERE meeting_call_id = ? LIMIT 1`,
    [callId]
  );
  const row = rows[0];
  if (!row) throw new HttpError(404, "Call invitation not found");
  const call = mapCall(row);
  if (call.callee_user_id !== userId && call.caller_user_id !== userId) {
    throw new HttpError(403, "Not allowed");
  }
  if (call.status !== "ringing") return call;
  const expires = call.expires_at ? new Date(call.expires_at).getTime() : 0;
  if (expires && Date.now() + 500 < expires) {
    throw new HttpError(409, "Call has not timed out yet");
  }
  await markCallMissedInternal(call);
  return { ...call, status: "missed" };
}

export async function cancelMeetingCalls(meetingId: number, userId: number) {
  await assertCanStartMeeting(meetingId, userId);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_call_invitations WHERE meeting_id = ? AND status = 'ringing'`,
    [meetingId]
  );
  await getPool().execute(
    `UPDATE meeting_call_invitations
     SET status = 'cancelled', responded_at = CURRENT_TIMESTAMP
     WHERE meeting_id = ? AND status = 'ringing'`,
    [meetingId]
  );
  for (const row of rows) {
    const call = mapCall(row);
    await emitToUser(call.callee_user_id, REALTIME_EVENTS.meetingCallCancelled, {
      meeting_call_id: call.meeting_call_id,
      meeting_id: meetingId,
      status: "cancelled",
    });
    await emitToUser(userId, REALTIME_EVENTS.meetingCallStatus, {
      meeting_id: meetingId,
      user_id: call.callee_user_id,
      status: "cancelled",
    });
  }
  return { cancelled: rows.length };
}

export async function markParticipantLeft(meetingId: number, userId: number) {
  await getPool().execute(
    `UPDATE meeting_call_invitations
     SET status = 'left', responded_at = CURRENT_TIMESTAMP
     WHERE meeting_id = ? AND callee_user_id = ? AND status = 'joined'`,
    [meetingId, userId]
  );
  const [hosts] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT caller_user_id FROM meeting_call_invitations WHERE meeting_id = ?`,
    [meetingId]
  );
  for (const row of hosts) {
    await emitToUser(asNumber(row.caller_user_id), REALTIME_EVENTS.meetingCallStatus, {
      meeting_id: meetingId,
      user_id: userId,
      status: "left",
    });
  }
}

export async function listMeetingCallStatus(meetingId: number, userId: number) {
  await expireStaleCalls();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const participants = await listMeetingParticipants(meetingId);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_call_invitations WHERE meeting_id = ? ORDER BY meeting_call_id DESC`,
    [meetingId]
  );
  const latest = new Map<number, MeetingCallRecord>();
  for (const row of rows) {
    const call = mapCall(row);
    if (!latest.has(call.callee_user_id)) {
      latest.set(call.callee_user_id, call);
    }
  }
  return participants.map((participant) => {
    if (participant.user_id === userId) {
      return {
        user_id: participant.user_id,
        full_name: participant.full_name,
        profile_image: participant.profile_image,
        status: "joined",
      };
    }
    const call = latest.get(participant.user_id);
    let status = "idle";
    if (call?.status === "ringing") status = "calling";
    else if (call?.status) status = call.status;
    return {
      user_id: participant.user_id,
      full_name: participant.full_name,
      profile_image: participant.profile_image,
      status,
    };
  });
}
