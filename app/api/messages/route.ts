import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import {
  countUnreadDirectMessages,
  listDirectMessageConversations,
} from "@/services/direct-message.service";

export async function GET() {
  return routeHandler(async () => {
    const user = await requireAuth();
    const [conversations, unreadCount] = await Promise.all([
      listDirectMessageConversations(user.user_id),
      countUnreadDirectMessages(user.user_id),
    ]);
    return jsonSuccess({ conversations, unreadCount });
  });
}
