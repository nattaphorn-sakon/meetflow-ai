import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { isDuplicateError } from "@/lib/api-response";
import { getPool, withTransaction } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asSqlDate,
  asSqlTime,
  asString,
  ensureNotificationEventColumns,
  ensureMeetingNotesColumn,
  ensureMeetingStatusColumn,
  ensureMeetingParticipantPresenceColumns,
  getColumns,
  insertRow,
  pickCol,
  type SqlParam,
  type SqlParams,
} from "@/lib/schema";
import { meetingLifecycle, meetingStatusToDb, MeetingDbStatus } from "@/lib/meeting-status";
import { firstName, REALTIME_EVENTS } from "@/lib/notification-types";
import { emitToMeetingRoom, emitToUser } from "@/lib/realtime-emit";
import {
  heartbeatLivePresence,
  leaveLivePresence,
  snapshotLivePresence,
  clearMeetingLivePresence,
} from "@/lib/live-meeting-presence";
import { sameUserId, uniqueUserIds } from "@/lib/user-id";
import {
  getNotificationForUser,
  insertMeetingInvitationNotification,
} from "@/services/notification.service";
import { assertUserExists, getPublicUserById } from "@/services/user.service";
import {
  assertProjectAccess,
  getProjectRow,
} from "@/services/project.service";
import {
  assertCanManageWorkspace,
  isWorkspaceMember,
} from "@/services/workspace.service";

export type ParticipantRecord = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  attendance_status: string;
};

export type MeetingRecord = {
  meeting_id: number;
  project_id: number;
  workspace_id: number;
  title: string;
  description: string;
  notes: string;
  meeting_date: string | null;
  start_time: string | null;
  end_time: string | null;
  duration: string | null;
  ai_enabled: boolean;
  status: string;
  live_started_at: string | null;
  live_ended_at: string | null;
  created_at: string | null;
  created_by: number;
  creator: {
    user_id: number;
    full_name: string;
    profile_image: string | null;
  } | null;
  participants: ParticipantRecord[];
};

async function creatorColumn() {
  return pickCol("meetings", ["created_by", "organizer_id", "host_id", "user_id"]);
}

async function meetingIdColumn() {
  return (await pickCol("meetings", ["meeting_id", "id"])) ?? "meeting_id";
}

async function meetingVisibilitySql(alias = "m") {
  // List/browse: creator, explicit participants, or members of the meeting's
  // project/workspace can see cards. Entering the room stays invitation-only.
  const meetingCols = await getColumns("meetings");
  const projectCols = await getColumns("projects");
  const idCol = (await meetingIdColumn()) ?? "meeting_id";
  const parts: string[] = [];
  const createdBy = await creatorColumn();
  if (createdBy) {
    parts.push(`\`${alias}\`.\`${createdBy}\` = ?`);
  }
  parts.push(`EXISTS (
    SELECT 1 FROM meeting_participants mp
    WHERE mp.meeting_id = \`${alias}\`.\`${idCol}\` AND mp.user_id = ?
  )`);
  if (meetingCols.has("project_id")) {
    parts.push(`EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = \`${alias}\`.project_id AND pm.user_id = ?
    )`);
    if (projectCols.has("workspace_id")) {
      parts.push(`EXISTS (
        SELECT 1 FROM projects p
        JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
        WHERE p.project_id = \`${alias}\`.project_id AND wm.user_id = ?
      )`);
    }
  }
  return {
    sql: parts.length ? `(${parts.join(" OR ")})` : "1 = 0",
    paramCount: parts.length,
  };
}

function unknownCreator(userId: number) {
  return {
    user_id: userId,
    full_name: "Unknown User",
    profile_image: null as string | null,
  };
}

function creatorFromRow(row: RowDataPacket, createdBy: number) {
  if (!createdBy) return null;
  const name = asString(row.creator_full_name).trim();
  if (row.creator_user_id) {
    return {
      user_id: asNumber(row.creator_user_id),
      full_name: name || "Unknown User",
      profile_image: row.creator_profile_image
        ? asString(row.creator_profile_image)
        : null,
    };
  }
  return unknownCreator(createdBy);
}

function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time;
  const total = h * 60 + m + minutes;
  const hh = String(Math.floor((total / 60) % 24)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function normalizeMeetingClock(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || /^today$/i.test(trimmed)) return null;
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return asSqlTime(trimmed);
  let hours = Number(match[1]);
  const meridiem = match[4]?.toUpperCase();
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${match[2]}`;
}

export async function listMeetingParticipants(
  meetingId: number
): Promise<ParticipantRecord[]> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT u.user_id, u.full_name, u.email, u.profile_image, mp.attendance_status
     FROM meeting_participants mp
     JOIN users u ON u.user_id = mp.user_id
     WHERE mp.meeting_id = ?`,
    [meetingId]
  );
  return rows.map((row) => ({
    user_id: asNumber(row.user_id),
    full_name: asString(row.full_name),
    email: asString(row.email),
    profile_image: row.profile_image ? asString(row.profile_image) : null,
    attendance_status: asString(row.attendance_status, "invited"),
  }));
}

export async function getMeetingRow(meetingId: number) {
  const idCol = await meetingIdColumn();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meetings WHERE \`${idCol}\` = ? LIMIT 1`,
    [meetingId]
  );
  if (!rows[0]) throw new HttpError(404, "Meeting not found");
  return rows[0];
}

export async function assertMeetingAccess(meetingId: number, userId: number) {
  const row = await getMeetingRow(meetingId);
  const projectId = asNumber(row.project_id);
  await assertProjectAccess(projectId, userId);
}

export async function isMeetingParticipantOrOrganizer(
  meetingId: number,
  userId: number
): Promise<boolean> {
  const row = await getMeetingRow(meetingId);
  const createdCol = await creatorColumn();
  if (createdCol && asNumber(row[createdCol]) === userId) return true;
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM meeting_participants WHERE meeting_id = ? AND user_id = ? LIMIT 1`,
    [meetingId, userId]
  );
  return Boolean(rows[0]);
}

export async function assertMeetingParticipantOrOrganizer(
  meetingId: number,
  userId: number
) {
  await getMeetingRow(meetingId);
  if (!(await isMeetingParticipantOrOrganizer(meetingId, userId))) {
    throw new HttpError(403, "You are not a participant of this meeting");
  }
}

export async function assertCanStartMeeting(meetingId: number, userId: number) {
  const row = await getMeetingRow(meetingId);
  const createdCol = await creatorColumn();
  if (createdCol && asNumber(row[createdCol]) === userId) return;
  const project = await getProjectRow(asNumber(row.project_id));
  await assertCanManageWorkspace(asNumber(project.workspace_id), userId);
}

export async function mapMeeting(
  row: RowDataPacket,
  participants?: ParticipantRecord[]
): Promise<MeetingRecord> {
  const titleCol = (await pickCol("meetings", ["title", "meeting_title", "name"])) ?? "title";
  const dateCol = await pickCol("meetings", ["meeting_date", "date"]);
  const timeCol = await pickCol("meetings", ["start_time", "time"]);
  const endCol = await pickCol("meetings", ["end_time"]);
  const createdCol = await creatorColumn();
  const aiCol = await pickCol("meetings", ["ai_enabled", "ai"]);
  const createdBy = asNumber(
    (createdCol ? row[createdCol] : undefined) ??
      row.created_by ??
      row.creator_user_id
  );
  const listed = participants ?? (await listMeetingParticipants(asNumber(row.meeting_id ?? row.id)));
  const ordered = [...listed].sort((a, b) => {
    if (a.user_id === createdBy) return -1;
    if (b.user_id === createdBy) return 1;
    return 0;
  });
  let creator = creatorFromRow(row, createdBy);
  if (createdBy && (!creator || creator.full_name === "Unknown User")) {
    const host = ordered.find((item) => item.user_id === createdBy);
    if (host) {
      creator = {
        user_id: host.user_id,
        full_name: host.full_name,
        profile_image: host.profile_image,
      };
    } else {
      try {
        const live = await getPublicUserById(createdBy);
        creator = {
          user_id: live.user_id,
          full_name: live.full_name,
          profile_image: live.profile_image,
        };
      } catch {
        creator = unknownCreator(createdBy);
      }
    }
  }
  let workspaceId = asNumber(row.workspace_id);
  if (!workspaceId && asNumber(row.project_id)) {
    try {
      const project = await getProjectRow(asNumber(row.project_id));
      workspaceId = asNumber(project.workspace_id);
    } catch {
      workspaceId = 0;
    }
  }
  return {
    meeting_id: asNumber(row.meeting_id ?? row.id),
    project_id: asNumber(row.project_id),
    workspace_id: workspaceId,
    title: asString(row[titleCol] ?? row.title),
    description: asString(row.description),
    notes: asString(row.notes),
    meeting_date: dateCol ? asSqlDate(row[dateCol]) : null,
    start_time: timeCol ? asSqlTime(row[timeCol]) : null,
    end_time: endCol ? asSqlTime(row[endCol]) : null,
    duration: row.duration ? asString(row.duration) : null,
    ai_enabled: aiCol ? Boolean(Number(row[aiCol])) : true,
    status: asString(row.status, "scheduled"),
    live_started_at: row.live_started_at
      ? asString(row.live_started_at)
      : null,
    live_ended_at: row.live_ended_at ? asString(row.live_ended_at) : null,
    created_at: row.created_at ? asString(row.created_at) : null,
    created_by: createdBy,
    creator,
    participants: ordered,
  };
}

export async function listMeetingsForUser(
  userId: number,
  workspaceId?: number
): Promise<MeetingRecord[]> {
  await ensureMeetingStatusColumn();
  await ensureMeetingNotesColumn();
  const createdCol = await creatorColumn();
  const visibility = await meetingVisibilitySql("m");
  const idCol = await meetingIdColumn();
  const params: SqlParams = Array.from({ length: visibility.paramCount }, () => userId);
  let workspaceSql = "";
  if (workspaceId && workspaceId > 0) {
    workspaceSql = ` AND EXISTS (
      SELECT 1 FROM projects pw
      WHERE pw.project_id = m.project_id AND pw.workspace_id = ?
    )`;
    params.push(workspaceId);
  }
  const creatorJoin = createdCol
    ? `LEFT JOIN users creator ON creator.user_id = m.\`${createdCol}\``
    : "LEFT JOIN users creator ON 1 = 0";
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT m.*,
            p.workspace_id AS workspace_id,
            creator.user_id AS creator_user_id,
            creator.full_name AS creator_full_name,
            creator.profile_image AS creator_profile_image
     FROM meetings m
     ${creatorJoin}
     LEFT JOIN projects p ON p.project_id = m.project_id
     WHERE ${visibility.sql}
     ${workspaceSql}
     ORDER BY m.\`${idCol}\` DESC`,
    params
  );
  const meetings: MeetingRecord[] = [];
  for (const row of rows) {
    meetings.push(await mapMeeting(row));
  }
  return meetings;
}

export async function getMeetingForUser(meetingId: number, userId: number) {
  await ensureMeetingStatusColumn();
  await ensureMeetingNotesColumn();
  const row = await getMeetingRow(meetingId);
  if (await isMeetingParticipantOrOrganizer(meetingId, userId)) {
    return mapMeeting(row);
  }
  try {
    await assertProjectAccess(asNumber(row.project_id), userId);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      throw new HttpError(404, "Meeting not found");
    }
    throw new HttpError(403, "You do not have access to this meeting");
  }
  return mapMeeting(row);
}

export async function createMeeting(
  userId: number,
  input: {
    project_id: number;
    title: string;
    description: string;
    meeting_date?: string;
    start_time?: string;
    end_time?: string;
    date?: string;
    time?: string;
    duration?: string;
    participant_ids: number[];
    ai_enabled?: boolean;
  }
): Promise<MeetingRecord> {
  await ensureMeetingStatusColumn();
  await ensureMeetingNotesColumn();
  await ensureMeetingParticipantPresenceColumns();
  await assertProjectAccess(input.project_id, userId);
  const project = await getProjectRow(input.project_id);
  const workspaceId = asNumber(project.workspace_id);
  const meetingDate = asSqlDate(input.meeting_date || input.date || null);
  const startTime = normalizeMeetingClock(input.start_time || input.time || null);
  const minutes = Number.parseInt(String(input.duration ?? ""), 10);
  const endTime =
    normalizeMeetingClock(input.end_time || null) ||
    (startTime && Number.isFinite(minutes) ? addMinutes(startTime, minutes) : null);
  if (!meetingDate) {
    throw new HttpError(400, "A valid meeting date is required.");
  }
  if (!startTime) {
    throw new HttpError(400, "Start time is required.");
  }
  if (!endTime) {
    throw new HttpError(400, "End time is required.");
  }
  if (endTime <= startTime) {
    throw new HttpError(400, "End time must be after start time.");
  }

  const invitedUserIds = uniqueUserIds(input.participant_ids).filter(
    (id) => !sameUserId(id, userId)
  );
  console.info("[CREATE MEETING]", {
    currentUserId: userId,
    participantIds: input.participant_ids,
    title: input.title,
  });
  console.info("[VALIDATION]", {
    creatorId: userId,
    inviteeIds: invitedUserIds,
  });
  if (invitedUserIds.length === 0) {
    throw new HttpError(
      400,
      "Select at least one participant other than yourself."
    );
  }
  await ensureNotificationEventColumns();
  const actor = await getPublicUserById(userId);
  let workspaceName = "the workspace";
  if (workspaceId > 0) {
    const workspace = await (
      await import("@/services/workspace.service")
    ).getWorkspaceById(workspaceId);
    workspaceName = workspace.name;
  }

  for (const participantId of invitedUserIds) {
    await assertUserExists(participantId);
    if (workspaceId > 0 && !(await isWorkspaceMember(workspaceId, participantId))) {
      throw new HttpError(400, "User is not a member of this workspace");
    }
  }

  const participantIds = Array.from(new Set([userId, ...invitedUserIds]));

  const { meetingId, notificationInsertResult } = await withTransaction(async (conn) => {
    const inserted = await insertRow(
      "meetings",
      {
        project_id: input.project_id,
        title: input.title,
        meeting_title: input.title,
        name: input.title,
        description: input.description,
        meeting_date: meetingDate,
        date: meetingDate,
        start_time: startTime,
        time: startTime,
        end_time: endTime,
        duration: input.duration ?? null,
        ai_enabled: input.ai_enabled ?? true,
        created_by: userId,
        organizer_id: userId,
        host_id: userId,
        status: "scheduled",
      },
      conn
    );
    const [idRows] = await conn.execute<RowDataPacket[]>(
      `SELECT LAST_INSERT_ID() AS id`
    );
    const id = asNumber(idRows[0]?.id) || inserted;
    if (!id) {
      throw new HttpError(500, "Unable to create meeting");
    }
    console.info("[MEETING CREATED]", {
      meetingId: id,
    });

    const participantColumns = await getColumns("meeting_participants");
    for (const participantId of participantIds) {
      const fields = ["meeting_id", "user_id"];
      const values: SqlParams = [id, participantId];
      if (participantColumns.has("attendance_status")) {
        fields.push("attendance_status");
        values.push("invited");
      } else if (participantColumns.has("status")) {
        fields.push("status");
        values.push("invited");
      }
      if (participantColumns.has("is_active")) {
        fields.push("is_active");
        values.push(0);
      }
      await conn.execute(
        `INSERT INTO meeting_participants (${fields.map((field) => `\`${field}\``).join(", ")})
         VALUES (${fields.map(() => "?").join(", ")})`,
        values
      );
    }
    const [savedParticipants] = await conn.execute<RowDataPacket[]>(
      `SELECT user_id FROM meeting_participants WHERE meeting_id = ?`,
      [id]
    );
    const savedIds = uniqueUserIds(
      savedParticipants.map((row) => row.user_id)
    );
    console.info("[PARTICIPANTS CREATED]", {
      meetingId: id,
      userIds: savedIds,
    });
    for (const expectedId of participantIds) {
      if (!savedIds.some((savedId) => sameUserId(savedId, expectedId))) {
        throw new HttpError(
          500,
          sameUserId(expectedId, userId)
            ? "Meeting host was not saved as a participant"
            : "Invited participant was not saved"
        );
      }
    }

    const notificationInsertResult: Array<Record<string, unknown>> = [];
    for (const receiverUserId of invitedUserIds) {
      const insertedNotification = await insertMeetingInvitationNotification(
        {
          receiverUserId,
          senderUserId: userId,
          meetingId: id,
          workspaceId: workspaceId > 0 ? workspaceId : null,
          projectId: input.project_id,
          title: `${firstName(actor.full_name)} invited you to meeting ${input.title}`,
          message: `Join ${input.title} in ${workspaceName}.`,
          link: `/meetings/${id}`,
        },
        conn
      );
      console.info("[NOTIFICATION CREATED]", {
        senderUserId: userId,
        receiverUserId,
        meetingId: id,
        notificationId: insertedNotification.notification_id,
      });
      notificationInsertResult.push(insertedNotification);
    }
    return { meetingId: id, notificationInsertResult };
  });

  for (let index = 0; index < invitedUserIds.length; index += 1) {
    const receiverUserId = invitedUserIds[index];
    const notificationId = asNumber(
      notificationInsertResult[index]?.notification_id
    );
    if (!receiverUserId || !notificationId) continue;
    try {
      const record = await getNotificationForUser(notificationId, receiverUserId);
      if (record) {
        await emitToUser(receiverUserId, REALTIME_EVENTS.notificationNew, {
          notification: record,
        });
      }
    } catch (error) {
      console.error("[meeting.invite] realtime emit failed", {
        participantId: receiverUserId,
        meetingId,
        error,
      });
    }
  }
  return getMeetingForUser(meetingId, userId);
}

export async function updateMeeting(
  meetingId: number,
  userId: number,
  patch: Record<string, unknown>
) {
  const changesSharedMeetingData = Object.keys(patch).some(
    (key) => key !== "notes"
  );
  if (changesSharedMeetingData) {
    await assertCanStartMeeting(meetingId, userId);
  } else {
    await assertMeetingAccess(meetingId, userId);
  }
  await ensureMeetingStatusColumn();
  await ensureMeetingNotesColumn();
  await ensureMeetingParticipantPresenceColumns();
  const sets: string[] = [];
  const params: SqlParams = [];
  const mapping: Record<string, string> = {
    title: "title",
    description: "description",
    notes: "notes",
    meeting_date: "meeting_date",
    start_time: "start_time",
    end_time: "end_time",
    status: "status",
    ai_enabled: "ai_enabled",
  };
  for (const [key, column] of Object.entries(mapping)) {
    if (patch[key] !== undefined) {
      let value = patch[key];
      if (key === "status" && typeof value === "string") {
        value = meetingStatusToDb(value);
      }
      if (key === "meeting_date") {
        value = asSqlDate(value);
        if (!value) {
          throw new HttpError(400, "A valid meeting date is required.");
        }
      }
      if (key === "start_time" || key === "end_time") {
        value = normalizeMeetingClock(value == null ? null : String(value));
        if (!value) {
          throw new HttpError(
            400,
            key === "start_time" ? "Start time is required." : "End time is required."
          );
        }
      }
      sets.push(`\`${column}\` = ?`);
      params.push(value as SqlParam);
    }
  }
  if (sets.length) {
    params.push(meetingId);
    await getPool().execute(
      `UPDATE meetings SET ${sets.join(", ")} WHERE meeting_id = ?`,
      params
    );
  }
  if (
    typeof patch.status === "string" &&
    meetingLifecycle(String(patch.status)) === "ENDED"
  ) {
    await getPool().execute(
      `UPDATE meetings SET live_ended_at = CURRENT_TIMESTAMP WHERE meeting_id = ?`,
      [meetingId]
    );
  }
  if (
    typeof patch.status === "string" &&
    meetingLifecycle(String(patch.status)) === "ENDED"
  ) {
    await clearActiveRoomPresence(meetingId);
    const meeting = await getMeetingForUser(meetingId, userId);
    await broadcastLiveMeetingState(meetingId, meeting.status, []);
    return meeting;
  }
  return getMeetingForUser(meetingId, userId);
}

export async function deleteMeeting(meetingId: number, userId: number) {
  await assertCanStartMeeting(meetingId, userId);
  await getPool().execute(`DELETE FROM meetings WHERE meeting_id = ?`, [
    meetingId,
  ]);
}

export async function addMeetingParticipant(
  meetingId: number,
  currentUserId: number,
  memberUserId: number
) {
  await assertMeetingAccess(meetingId, currentUserId);
  await ensureMeetingParticipantPresenceColumns();
  await assertUserExists(memberUserId);
  const [existing] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM meeting_participants WHERE meeting_id = ? AND user_id = ? LIMIT 1`,
    [meetingId, memberUserId]
  );
  if (existing[0]) {
    throw new HttpError(409, "User is already a member");
  }
  try {
    await insertRow("meeting_participants", {
      meeting_id: meetingId,
      user_id: memberUserId,
      attendance_status: "invited",
      is_active: 0,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      throw new HttpError(409, "User is already a member");
    }
    throw error;
  }
  const list = await listMeetingParticipants(meetingId);
  const added = list.find((item) => item.user_id === memberUserId);
  if (!added) throw new HttpError(500, "Unable to add participant");
  const meeting = await getMeetingForUser(meetingId, currentUserId);
  const project = await getProjectRow(meeting.project_id);
  const workspace = await (
    await import("@/services/workspace.service")
  ).getWorkspaceById(asNumber(project.workspace_id));
  const actor = await getPublicUserById(currentUserId);
  if (memberUserId !== currentUserId) {
    const insertedNotification = await insertMeetingInvitationNotification({
      receiverUserId: memberUserId,
      senderUserId: currentUserId,
      meetingId,
      workspaceId: asNumber(project.workspace_id),
      projectId: meeting.project_id,
      title: `${firstName(actor.full_name)} invited you to meeting ${meeting.title}`,
      message: `Join ${meeting.title} in ${workspace.name}.`,
      link: `/meetings/${meetingId}`,
    });
    if (insertedNotification.notification_id) {
      const record = await getNotificationForUser(
        insertedNotification.notification_id,
        memberUserId
      );
      if (record) {
        await emitToUser(memberUserId, REALTIME_EVENTS.notificationNew, {
          notification: record,
        });
      }
    }
  }
  return added;
}

export async function removeMeetingParticipant(
  meetingId: number,
  currentUserId: number,
  memberUserId: number
) {
  await assertMeetingAccess(meetingId, currentUserId);
  await getPool().execute(
    `DELETE FROM meeting_participants WHERE meeting_id = ? AND user_id = ?`,
    [meetingId, memberUserId]
  );
}

export async function getMeetingSummary(meetingId: number, userId: number) {
  await assertMeetingAccess(meetingId, userId);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_summaries WHERE meeting_id = ? LIMIT 1`,
    [meetingId]
  );
  return rows[0] ?? null;
}

export async function upsertMeetingSummary(
  meetingId: number,
  userId: number,
  input: { transcript?: string; summary?: string; key_points?: string | string[] }
) {
  await assertMeetingAccess(meetingId, userId);
  const keyPoints = Array.isArray(input.key_points)
    ? JSON.stringify(input.key_points)
    : input.key_points ?? "";
  const [existing] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_summaries WHERE meeting_id = ? LIMIT 1`,
    [meetingId]
  );
  if (existing[0]) {
    await getPool().execute(
      `UPDATE meeting_summaries
       SET transcript = ?, summary = ?, key_points = ?
       WHERE meeting_id = ?`,
      [input.transcript ?? "", input.summary ?? "", keyPoints, meetingId]
    );
  } else {
    await insertRow("meeting_summaries", {
      meeting_id: meetingId,
      transcript: input.transcript ?? "",
      summary: input.summary ?? "",
      key_points: keyPoints,
    });
  }
  return getMeetingSummary(meetingId, userId);
}

export async function listActionItems(meetingId: number, userId: number) {
  await assertMeetingAccess(meetingId, userId);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM ai_action_items WHERE meeting_id = ?`,
    [meetingId]
  );
  return rows;
}

export async function createActionItem(
  meetingId: number,
  userId: number,
  text: string
) {
  await assertMeetingAccess(meetingId, userId);
  const id = await insertRow("ai_action_items", {
    meeting_id: meetingId,
    text,
    is_converted_to_task: 0,
  });
  return { action_item_id: id, meeting_id: meetingId, text, is_converted_to_task: false };
}

export type LiveRoomParticipant = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
};

export type ActiveParticipantRecord = LiveRoomParticipant;

async function listActiveUserIds(meetingId: number): Promise<number[]> {
  await ensureMeetingParticipantPresenceColumns();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM meeting_participants
     WHERE meeting_id = ?
       AND is_active = 1
       AND last_seen_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 30 SECOND)`,
    [meetingId]
  );
  return uniqueUserIds(rows.map((row) => row.user_id));
}

async function hydrateActiveParticipants(
  userIds: number[]
): Promise<ActiveParticipantRecord[]> {
  const members: ActiveParticipantRecord[] = [];
  for (const userId of uniqueUserIds(userIds)) {
    try {
      const user = await getPublicUserById(userId);
      members.push({
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        profile_image: user.profile_image,
      });
    } catch {
      // skip missing users
    }
  }
  return members;
}

export async function listActiveRoomParticipants(
  meetingId: number
): Promise<ActiveParticipantRecord[]> {
  return hydrateActiveParticipants(await listActiveUserIds(meetingId));
}

export async function listLiveRoomParticipants(
  meetingId: number
): Promise<LiveRoomParticipant[]> {
  return listActiveRoomParticipants(meetingId);
}

async function setParticipantRoomActive(
  meetingId: number,
  userId: number,
  active: boolean
) {
  await ensureMeetingParticipantPresenceColumns();
  if (active) {
    const [updated] = await getPool().execute<ResultSetHeader>(
      `UPDATE meeting_participants
       SET is_active = 1,
           joined_at = CURRENT_TIMESTAMP,
           last_seen_at = CURRENT_TIMESTAMP
       WHERE meeting_id = ? AND user_id = ?`,
      [meetingId, userId]
    );
    if (Number(updated.affectedRows ?? 0) > 0) return;
    try {
      await insertRow("meeting_participants", {
        meeting_id: meetingId,
        user_id: userId,
        attendance_status: "invited",
        is_active: 1,
        joined_at: new Date(),
        last_seen_at: new Date(),
      });
    } catch {
      await getPool().execute(
        `UPDATE meeting_participants
         SET is_active = 1,
             joined_at = CURRENT_TIMESTAMP,
             last_seen_at = CURRENT_TIMESTAMP
         WHERE meeting_id = ? AND user_id = ?`,
        [meetingId, userId]
      );
    }
    return;
  }
  await getPool().execute(
    `UPDATE meeting_participants
     SET is_active = 0, last_seen_at = NULL
     WHERE meeting_id = ? AND user_id = ?`,
    [meetingId, userId]
  );
}

async function clearActiveRoomPresence(meetingId: number) {
  await ensureMeetingParticipantPresenceColumns();
  await getPool().execute(
    `UPDATE meeting_participants
     SET is_active = 0, last_seen_at = NULL
     WHERE meeting_id = ?`,
    [meetingId]
  );
  await clearMeetingLivePresence(String(meetingId));
}

async function broadcastLiveMeetingState(
  meetingId: number,
  status: string,
  activeParticipants: ActiveParticipantRecord[],
  change?: { type: "joined" | "left"; userId: number }
) {
  const roomId = String(meetingId);
  const life = meetingLifecycle(status);
  const payload = {
    meetingId: roomId,
    status: life,
    participants: activeParticipants,
    activeParticipants,
    activeParticipantCount: activeParticipants.length,
    userId: change?.userId,
  };
  await emitToMeetingRoom(meetingId, REALTIME_EVENTS.meetingStatusChanged, payload);
  await emitToMeetingRoom(
    meetingId,
    REALTIME_EVENTS.meetingParticipantsUpdated,
    payload
  );
  if (change?.type === "joined") {
    await emitToMeetingRoom(meetingId, REALTIME_EVENTS.participantJoined, payload);
  }
  if (change?.type === "left") {
    await emitToMeetingRoom(meetingId, REALTIME_EVENTS.participantLeft, payload);
  }
  const invited = await listMeetingParticipants(meetingId);
  const notifyIds = uniqueUserIds([
    ...invited.map((item) => item.user_id),
    ...activeParticipants.map((item) => item.user_id),
    change?.userId,
  ]);
  for (const notifyUserId of notifyIds) {
    await emitToUser(notifyUserId, REALTIME_EVENTS.meetingStatusChanged, payload);
    await emitToUser(
      notifyUserId,
      REALTIME_EVENTS.meetingParticipantsUpdated,
      payload
    );
    if (change?.type === "joined") {
      await emitToUser(notifyUserId, REALTIME_EVENTS.participantJoined, payload);
    }
    if (change?.type === "left") {
      await emitToUser(notifyUserId, REALTIME_EVENTS.participantLeft, payload);
    }
  }
}

export async function touchLiveRoomPresence(meetingId: number, userId: number) {
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  await ensureMeetingStatusColumn();
  await ensureMeetingParticipantPresenceColumns();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM meeting_participants
     WHERE meeting_id = ? AND user_id = ? AND is_active = 1
     LIMIT 1`,
    [meetingId, userId]
  );
  if (!rows[0]) {
    const activeIds = await listActiveUserIds(meetingId);
    const meetings = await snapshotLivePresence();
    return {
      meetingId: String(meetingId),
      activeCount: activeIds.length,
      meetings,
    };
  }
  await getPool().execute(
    `UPDATE meeting_participants
     SET last_seen_at = CURRENT_TIMESTAMP
     WHERE meeting_id = ? AND user_id = ? AND is_active = 1`,
    [meetingId, userId]
  );
  const meetingRow = await getMeetingRow(meetingId);
  const life = meetingLifecycle(asString(meetingRow.status, "scheduled"));
  if (life === "SCHEDULED" || life === "ENDED") {
    const idCol = await meetingIdColumn();
    await getPool().execute(
      `UPDATE meetings
       SET status = ?,
           live_started_at = CURRENT_TIMESTAMP,
           live_ended_at = NULL
       WHERE \`${idCol}\` = ?`,
      [MeetingDbStatus.IN_PROGRESS, meetingId]
    );
    const activeParticipants = await listActiveRoomParticipants(meetingId);
    await broadcastLiveMeetingState(
      meetingId,
      MeetingDbStatus.IN_PROGRESS,
      activeParticipants
    );
  }
  return heartbeatLivePresence(String(meetingId), userId);
}

export async function joinLiveMeetingRoom(meetingId: number, userId: number) {
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  await ensureMeetingStatusColumn();
  await ensureMeetingParticipantPresenceColumns();
  const activeBefore = await listActiveUserIds(meetingId);
  let alreadyActive = activeBefore.includes(userId);
  const row = await getMeetingRow(meetingId);
  const life = meetingLifecycle(asString(row.status, "scheduled"));
  if (life === "CANCELLED") {
    throw new HttpError(409, "This meeting was cancelled.");
  }
  const shouldStartLive =
    life === "SCHEDULED" ||
    life === "ENDED" ||
    (life === "IN_PROGRESS" && activeBefore.length === 0);
  if (shouldStartLive) {
    await clearActiveRoomPresence(meetingId);
    alreadyActive = false;
    const idCol = await meetingIdColumn();
    await getPool().execute(
      `UPDATE meetings
       SET status = ?,
           live_started_at = CURRENT_TIMESTAMP,
           live_ended_at = NULL
       WHERE \`${idCol}\` = ?`,
      [MeetingDbStatus.IN_PROGRESS, meetingId]
    );
  }
  await setParticipantRoomActive(meetingId, userId, true);
  const presence = await heartbeatLivePresence(String(meetingId), userId);
  const meeting = await getMeetingForUser(meetingId, userId);
  const activeParticipants = await listActiveRoomParticipants(meetingId);
  await broadcastLiveMeetingState(
    meetingId,
    meeting.status,
    activeParticipants,
    alreadyActive ? undefined : { type: "joined", userId }
  );
  return {
    meetingId: String(meetingId),
    activeCount: activeParticipants.length,
    meetings: presence.meetings,
    status: meeting.status,
    meeting,
    participants: activeParticipants,
    activeParticipants,
  };
}

export async function leaveLiveMeetingRoom(meetingId: number, userId: number) {
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  await setParticipantRoomActive(meetingId, userId, false);
  const presence = await leaveLivePresence(String(meetingId), userId);
  const activeParticipants = await listActiveRoomParticipants(meetingId);
  let meeting = await getMeetingForUser(meetingId, userId);
  if (
    activeParticipants.length === 0 &&
    meetingLifecycle(meeting.status) === "IN_PROGRESS"
  ) {
    const idCol = await meetingIdColumn();
    await getPool().execute(
      `UPDATE meetings
       SET status = ?, live_ended_at = CURRENT_TIMESTAMP
       WHERE \`${idCol}\` = ?`,
      [MeetingDbStatus.ENDED, meetingId]
    );
    meeting = await getMeetingForUser(meetingId, userId);
  }
  await broadcastLiveMeetingState(
    meetingId,
    meeting.status,
    activeParticipants,
    { type: "left", userId }
  );
  return {
    meetingId: String(meetingId),
    activeCount: activeParticipants.length,
    meetings: presence.meetings,
    status: meeting.status,
    meeting,
    participants: activeParticipants,
    activeParticipants,
  };
}

