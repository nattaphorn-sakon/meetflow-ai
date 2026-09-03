import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseOptionalPositiveInt,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { createTaskSchema } from "@/lib/validation";
import { createTask, listTasksForUser } from "@/services/task.service";
import { assertWorkspaceAccess } from "@/services/workspace.service";

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = new URL(request.url).searchParams;
    const projectId = parseOptionalPositiveInt(params.get("project_id"));
    const workspaceId = parseOptionalPositiveInt(params.get("workspace_id"));
    if (workspaceId) {
      await assertWorkspaceAccess(workspaceId, user.user_id);
    }
    if (!workspaceId && !projectId) {
      return jsonSuccess([]);
    }
    return jsonSuccess(
      await listTasksForUser(user.user_id, {
        project_id: projectId,
        workspace_id: workspaceId,
        status: params.get("status") ?? undefined,
        assigned_to: params.get("assigned_to") ?? undefined,
        priority: params.get("priority") ?? undefined,
      })
    );
  });
}

export async function POST(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const body = parseBody(createTaskSchema, await readJson(request));
    return jsonSuccess(await createTask(user.user_id, body), 201);
  });
}
