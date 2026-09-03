import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { signSignalingToken } from "@/lib/signaling-token";
import { assertMeetingParticipantOrOrganizer } from "@/services/meeting.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    await assertMeetingParticipantOrOrganizer(meetingId, user.user_id);
    const token = signSignalingToken({
      meeting_id: meetingId,
      user_id: user.user_id,
      full_name: user.full_name,
      email: user.email,
      profile_image: user.profile_image,
    });
    return jsonSuccess({
      token,
      meeting_id: meetingId,
    });
  });
}
