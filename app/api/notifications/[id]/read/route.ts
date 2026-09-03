import { jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import {
  assertNotificationOwner,
  markNotificationRead,
} from "@/services/notification.service";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const id = parseIdParam((await context.params).id, "notification id");
    await assertNotificationOwner(id, user.user_id);
    await markNotificationRead(id, user.user_id);
    return jsonSuccess({ updated: true });
  });
}
