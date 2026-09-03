import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { markAllNotificationsRead } from "@/services/notification.service";

export async function PATCH() {
  return routeHandler(async () => {
    const user = await requireAuth();
    await markAllNotificationsRead(user.user_id);
    return jsonSuccess({ updated: true });
  });
}
