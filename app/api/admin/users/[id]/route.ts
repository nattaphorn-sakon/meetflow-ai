import { z } from "zod";

import { jsonSuccess } from "@/lib/api-response";
import { parseBody, parseIdParam, readJson, requireAdmin, routeHandler } from "@/lib/http";
import { setAdminUserStatus } from "@/services/admin.service";

const patchUserSchema = z.object({
  status: z.enum(["active", "inactive"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const admin = await requireAdmin();
    const userId = parseIdParam((await context.params).id, "user id");
    const body = parseBody(patchUserSchema, await readJson(request));
    return jsonSuccess(await setAdminUserStatus(admin.user_id, userId, body.status));
  });
}
