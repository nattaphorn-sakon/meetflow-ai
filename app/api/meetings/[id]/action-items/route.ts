import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { actionItemSchema } from "@/lib/validation";
import {
  createMeetingActionItem,
  listMeetingActionItems,
} from "@/services/ai-task.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const sessionDate = new URL(request.url).searchParams.get("date") ?? undefined;
    return jsonSuccess(
      await listMeetingActionItems(
        parseIdParam((await context.params).id, "meeting id"),
        user.user_id,
        sessionDate
      )
    );
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    const body = parseBody(actionItemSchema, await readJson(request));
    return jsonSuccess(
      await createMeetingActionItem(meetingId, user.user_id, body.text),
      201
    );
  });
}
