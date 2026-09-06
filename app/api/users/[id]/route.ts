import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { getPublicUserForViewer } from "@/services/user.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const viewer = await requireAuth();
    const { id } = await context.params;
    const user = await getPublicUserForViewer(
      viewer.user_id,
      parseIdParam(id, "user id")
    );
    const { role: _role, ...safe } = user;
    void _role;
    return jsonSuccess(safe);
  });
}
