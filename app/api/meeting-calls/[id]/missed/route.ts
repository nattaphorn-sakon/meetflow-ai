import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { markMeetingCallMissed } from "@/services/meeting-call.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const callId = parseIdParam((await context.params).id, "call id");
    return jsonSuccess(await markMeetingCallMissed(callId, user.user_id));
  });
}
