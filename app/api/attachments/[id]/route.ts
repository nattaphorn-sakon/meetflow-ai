import { unlink } from "fs/promises";
import path from "path";

import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { deleteAttachment } from "@/services/attachment.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const deleted = await deleteAttachment(
      parseIdParam((await context.params).id, "attachment id"),
      user.user_id
    );
    if (
      deleted.file_url?.startsWith("/uploads/attachments/") &&
      !deleted.file_url.includes("..")
    ) {
      await unlink(
        path.join(process.cwd(), "public", deleted.file_url.replace(/^\//, ""))
      ).catch(() => undefined);
    }
    return jsonSuccess({ deleted: true });
  });
}
