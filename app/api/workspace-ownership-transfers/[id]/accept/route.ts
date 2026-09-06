import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { acceptWorkspaceOwnershipTransfer } from "@/services/workspace-ownership-transfer.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const transferId = parseIdParam((await context.params).id, "transfer id");
    await acceptWorkspaceOwnershipTransfer(transferId, user.user_id);
    return jsonSuccess({ accepted: true });
  });
}
