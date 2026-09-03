import { jsonError, jsonSuccess } from "@/lib/api-response";
import { normalizeEmail } from "@/lib/email";
import { requireAuth, routeHandler } from "@/lib/http";
import {
  searchUsersByEmail,
  searchUsersByEmailForWorkspace,
} from "@/services/user.service";
import { assertWorkspaceAccess } from "@/services/workspace.service";

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = new URL(request.url).searchParams;
    const email = normalizeEmail(params.get("email") ?? "");
    if (!email) {
      return jsonError("Email is required.", 400);
    }

    const scope = params.get("scope");
    const workspaceRaw = params.get("workspace_id") ?? "";
    const workspaceId = Number(workspaceRaw);

    if (scope === "workspace") {
      if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
        return jsonError("Please select a workspace.", 400);
      }
      await assertWorkspaceAccess(workspaceId, user.user_id);
      return jsonSuccess(
        await searchUsersByEmailForWorkspace(email, workspaceId, user.user_id)
      );
    }

    return jsonSuccess(await searchUsersByEmail(email, user.user_id));
  });
}
