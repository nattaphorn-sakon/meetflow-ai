import { jsonSuccess } from "@/lib/api-response";
import { parseOptionalPositiveInt, requireAuth, routeHandler } from "@/lib/http";
import { emptyReports, getReports } from "@/services/report.service";
import { assertProjectAccess } from "@/services/project.service";
import { assertWorkspaceAccess } from "@/services/workspace.service";

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const search = new URL(request.url).searchParams;
    const workspaceId = parseOptionalPositiveInt(search.get("workspace_id"));
    const projectId = parseOptionalPositiveInt(search.get("project_id"));
    if (!workspaceId) {
      return jsonSuccess(emptyReports());
    }
    await assertWorkspaceAccess(workspaceId, user.user_id);
    if (projectId) {
      await assertProjectAccess(projectId, user.user_id);
    }
    return jsonSuccess(
      await getReports(user.user_id, {
        workspaceId,
        projectId,
      })
    );
  });
}
