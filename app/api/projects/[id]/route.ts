import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { patchProjectSchema } from "@/lib/validation";
import {
  deleteProject,
  getProjectForUser,
  updateProject,
} from "@/services/project.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const projectId = parseIdParam((await context.params).id, "project id");
    return jsonSuccess(await getProjectForUser(projectId, user.user_id));
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const projectId = parseIdParam((await context.params).id, "project id");
    const body = parseBody(patchProjectSchema, await readJson(request));
    return jsonSuccess(await updateProject(projectId, user.user_id, body));
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const projectId = parseIdParam((await context.params).id, "project id");
    await deleteProject(projectId, user.user_id);
    return jsonSuccess({ deleted: true });
  });
}
