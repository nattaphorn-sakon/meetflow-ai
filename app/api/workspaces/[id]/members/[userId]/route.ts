import { jsonSuccess } from "@/lib/api-response";
import { HttpError, parseBody, parseIdParam, readJson, requireAuth, routeHandler } from "@/lib/http";
import { patchWorkspaceMemberRoleSchema } from "@/lib/validation";
import {
  removeWorkspaceMember,
  transferWorkspaceOwner,
} from "@/services/workspace.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = await context.params;
    const workspaceId = parseIdParam(params.id, "workspace id");
    const memberUserId = parseIdParam(params.userId, "user id");
    const body = parseBody(patchWorkspaceMemberRoleSchema, await readJson(request));
    if (body.role !== "owner") {
      throw new HttpError(
        400,
        "Transfer workspace ownership to change the current owner to a member."
      );
    }
    return jsonSuccess(
      await transferWorkspaceOwner(workspaceId, user.user_id, memberUserId)
    );
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = await context.params;
    await removeWorkspaceMember(
      parseIdParam(params.id, "workspace id"),
      user.user_id,
      parseIdParam(params.userId, "user id")
    );
    return jsonSuccess({ deleted: true });
  });
}
