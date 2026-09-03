import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { deleteAttachment } from "@/services/attachment.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    await deleteAttachment(
      parseIdParam((await context.params).id, "attachment id"),
      user.user_id
    );
    return jsonSuccess({ deleted: true });
  });
}
