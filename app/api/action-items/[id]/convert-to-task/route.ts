import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { convertActionItemSchema } from "@/lib/validation";
import { convertActionItemToTask } from "@/services/task.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const id = parseIdParam((await context.params).id, "action item id");
    let body: unknown = {};
    try {
      body = await readJson(request);
    } catch {
      body = {};
    }
    const parsed = parseBody(convertActionItemSchema, body ?? {});
    return jsonSuccess(
      await convertActionItemToTask(id, user.user_id, parsed),
      201
    );
  });
}
