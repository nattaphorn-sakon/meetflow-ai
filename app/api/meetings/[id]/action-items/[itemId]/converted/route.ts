import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { markActionItemConvertedSchema } from "@/lib/validation";
import { markActionItemConverted } from "@/services/ai-task.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; itemId: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = await context.params;
    const meetingId = parseIdParam(params.id, "meeting id");
    const actionItemId = parseIdParam(params.itemId, "action item id");
    const body = parseBody(markActionItemConvertedSchema, await readJson(request));
    return jsonSuccess(
      await markActionItemConverted(
        meetingId,
        actionItemId,
        user.user_id,
        body.task_id
      )
    );
  });
}
