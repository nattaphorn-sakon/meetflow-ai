import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { transferWorkspaceOwnerSchema } from "@/lib/validation";
import { transferWorkspaceOwner } from "@/services/workspace.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    const body = parseBody(transferWorkspaceOwnerSchema, await readJson(request));
    return jsonSuccess(
      await transferWorkspaceOwner(
        workspaceId,
        user.user_id,
        body.new_owner_user_id
      )
    );
  });
}
