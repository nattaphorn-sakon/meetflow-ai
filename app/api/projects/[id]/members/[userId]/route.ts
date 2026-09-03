import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { removeProjectMember } from "@/services/project.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = await context.params;
    await removeProjectMember(
      parseIdParam(params.id, "project id"),
      user.user_id,
      parseIdParam(params.userId, "user id")
    );
    return jsonSuccess({ deleted: true });
  });
}
