import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { patchWorkspaceSchema } from "@/lib/validation";
import {
  assertWorkspaceAccess,
  deleteWorkspace,
  getWorkspaceById,
  updateWorkspace,
} from "@/services/workspace.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    await assertWorkspaceAccess(workspaceId, user.user_id);
    return jsonSuccess(await getWorkspaceById(workspaceId));
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    const body = parseBody(patchWorkspaceSchema, await readJson(request));
    return jsonSuccess(await updateWorkspace(workspaceId, user.user_id, body));
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    await deleteWorkspace(workspaceId, user.user_id);
    return jsonSuccess({ deleted: true });
  });
}
