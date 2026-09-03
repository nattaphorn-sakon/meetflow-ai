import { jsonError, jsonSuccess } from "@/lib/api-response";
import { parseOptionalPositiveInt, requireAuth, routeHandler } from "@/lib/http";
import { searchAccessible } from "@/services/search.service";
import { assertWorkspaceAccess } from "@/services/workspace.service";

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = new URL(request.url).searchParams;
    const q = (params.get("q") ?? "").trim();
    if (!q) {
      return jsonError("Search query is required.", 400);
    }
    const workspaceId = parseOptionalPositiveInt(params.get("workspace_id"));
    if (workspaceId) {
      await assertWorkspaceAccess(workspaceId, user.user_id);
    }
    return jsonSuccess(await searchAccessible(user.user_id, q, workspaceId));
  });
}
