import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { getPendingOwnershipTransfer } from "@/services/workspace-ownership-transfer.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    return jsonSuccess(await getPendingOwnershipTransfer(workspaceId, user.user_id));
  });
}
