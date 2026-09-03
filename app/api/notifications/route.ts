import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { listNotifications } from "@/services/notification.service";

export async function GET() {
  return routeHandler(async () => {
    const user = await requireAuth();
    const rows = await listNotifications(user.user_id);
    console.info("[NOTIFICATIONS GET]", {
      authenticatedUserId: user.user_id,
      returnedNotificationIds: rows.map((row) => row.notification_id),
    });
    return jsonSuccess(rows);
  });
}
