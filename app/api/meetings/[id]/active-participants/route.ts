import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import {
  assertMeetingParticipantOrOrganizer,
  listActiveRoomParticipants,
} from "@/services/meeting.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    await assertMeetingParticipantOrOrganizer(meetingId, user.user_id);
    return jsonSuccess(await listActiveRoomParticipants(meetingId));
  });
}
