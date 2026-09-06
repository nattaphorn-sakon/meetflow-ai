import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { createTaskCommentSchema } from "@/lib/validation";
import { addTaskComment, listTaskComments } from "@/services/task.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const taskId = parseIdParam((await context.params).id, "task id");
    return jsonSuccess(await listTaskComments(taskId, user.user_id));
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const taskId = parseIdParam((await context.params).id, "task id");
    const body = parseBody(createTaskCommentSchema, await readJson(request));
    return jsonSuccess(
      await addTaskComment(taskId, user.user_id, body.body),
      201
    );
  });
}
