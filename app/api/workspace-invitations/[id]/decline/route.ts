import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { declineWorkspaceInvitation } from "@/services/workspace-invitation.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const invitationId = parseIdParam((await context.params).id, "invitation id");
    return jsonSuccess(
      await declineWorkspaceInvitation(invitationId, user.user_id)
    );
  });
}
