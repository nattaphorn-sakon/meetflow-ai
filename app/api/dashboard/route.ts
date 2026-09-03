import { jsonSuccess } from "@/lib/api-response";
import { parseOptionalPositiveInt, requireAuth, routeHandler } from "@/lib/http";
import { emptyDashboard, emptyWeekActivity, getDashboard } from "@/services/dashboard.service";
import { assertWorkspaceAccess } from "@/services/workspace.service";

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseOptionalPositiveInt(
      new URL(request.url).searchParams.get("workspace_id")
    );
    try {
      if (!workspaceId) {
        return jsonSuccess({
          ...emptyDashboard,
          weeklyActivity: emptyWeekActivity(user.timezone || "Asia/Bangkok"),
        });
      }
      await assertWorkspaceAccess(workspaceId, user.user_id);
      return jsonSuccess(
        await getDashboard(
          user.user_id,
          user.timezone || "Asia/Bangkok",
          workspaceId
        )
      );
    } catch (error) {
      console.error("Dashboard API error:", error);
      return jsonSuccess({
        ...emptyDashboard,
        weeklyActivity: emptyWeekActivity(user.timezone || "Asia/Bangkok"),
      });
    }
  });
}
