import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { getPublicUserById } from "@/services/user.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    await requireAuth();
    const { id } = await context.params;
    const user = await getPublicUserById(parseIdParam(id, "user id"));
    const { role: _role, ...safe } = user;
    void _role;
    return jsonSuccess(safe);
  });
}
