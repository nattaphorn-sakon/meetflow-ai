import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { listPendingWorkspaceInvitations } from "@/services/workspace-invitation.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    return jsonSuccess(
      await listPendingWorkspaceInvitations(workspaceId, user.user_id)
    );
  });
}
