import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { markParticipantLeft } from "@/services/meeting-call.service";
import { assertMeetingParticipantOrOrganizer } from "@/services/meeting.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    await assertMeetingParticipantOrOrganizer(meetingId, user.user_id);
    await markParticipantLeft(meetingId, user.user_id);
    return jsonSuccess({ left: true });
  });
}
