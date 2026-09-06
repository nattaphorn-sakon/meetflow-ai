import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { generateMeetingActionItems } from "@/services/ai-task.service";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    const sessionDate = new URL(request.url).searchParams.get("date") ?? undefined;
    return jsonSuccess(
      await generateMeetingActionItems(meetingId, user.user_id, sessionDate)
    );
  });
}
