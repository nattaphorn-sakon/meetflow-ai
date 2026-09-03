import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { patchTaskSchema } from "@/lib/validation";
import { deleteTask, getTaskForUser, updateTask } from "@/services/task.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    return jsonSuccess(
      await getTaskForUser(
        parseIdParam((await context.params).id, "task id"),
        user.user_id
      )
    );
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const taskId = parseIdParam((await context.params).id, "task id");
    const body = parseBody(patchTaskSchema, await readJson(request));
    return jsonSuccess(await updateTask(taskId, user.user_id, body));
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    await deleteTask(
      parseIdParam((await context.params).id, "task id"),
      user.user_id
    );
    return jsonSuccess({ deleted: true });
  });
}
