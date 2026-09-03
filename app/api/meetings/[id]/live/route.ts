import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import {
  assertMeetingParticipantOrOrganizer,
  joinLiveMeetingRoom,
  leaveLiveMeetingRoom,
  listActiveRoomParticipants,
  getMeetingForUser,
  touchLiveRoomPresence,
} from "@/services/meeting.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    await assertMeetingParticipantOrOrganizer(meetingId, user.user_id);
    const meeting = await getMeetingForUser(meetingId, user.user_id);
    const participants = await listActiveRoomParticipants(meetingId);
    return jsonSuccess({
      meeting_id: meetingId,
      status: meeting.status,
      participants,
    });
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    await assertMeetingParticipantOrOrganizer(meetingId, user.user_id);
    let join = false;
    try {
      const body = (await request.json()) as { join?: boolean };
      join = body?.join === true;
    } catch {
      join = false;
    }
    if (join) {
      return jsonSuccess(await joinLiveMeetingRoom(meetingId, user.user_id));
    }
    const result = await touchLiveRoomPresence(meetingId, user.user_id);
    return jsonSuccess(result);
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    await assertMeetingParticipantOrOrganizer(meetingId, user.user_id);
    const result = await leaveLiveMeetingRoom(meetingId, user.user_id);
    return jsonSuccess(result);
  });
}
