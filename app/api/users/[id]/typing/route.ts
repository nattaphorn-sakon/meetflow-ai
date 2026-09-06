import { jsonSuccess } from "@/lib/api-response";
import {
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { emitToUser } from "@/lib/realtime-emit";
import { REALTIME_EVENTS } from "@/lib/notification-types";
import { assertCanDirectMessage } from "@/services/direct-message.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const peerId = parseIdParam((await context.params).id, "user id");
    await assertCanDirectMessage(user.user_id, peerId);
    const raw = await readJson(request);
    const typing =
      Boolean(raw) &&
      typeof raw === "object" &&
      (raw as { typing?: unknown }).typing === true;
    await emitToUser(peerId, REALTIME_EVENTS.directMessageTyping, {
      senderUserId: user.user_id,
      recipientUserId: peerId,
      typing,
    });
    return jsonSuccess({ sent: true });
  });
}
