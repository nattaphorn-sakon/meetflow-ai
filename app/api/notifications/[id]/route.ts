import { jsonSuccess } from "@/lib/api-response";
import {
  parseIdParam,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import {
  assertNotificationOwner,
  deleteNotification,
} from "@/services/notification.service";
import { getNotificationDetail } from "@/services/notification-detail.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const id = parseIdParam((await context.params).id, "notification id");
    return jsonSuccess(await getNotificationDetail(id, user.user_id));
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const id = parseIdParam((await context.params).id, "notification id");
    await assertNotificationOwner(id, user.user_id);
    await deleteNotification(id, user.user_id);
    return jsonSuccess({ deleted: true });
  });
}
