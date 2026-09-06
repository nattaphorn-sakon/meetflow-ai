import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { meetingChatMessageSchema } from "@/lib/validation";
import {
  createDirectMessage,
  listDirectMessages,
} from "@/services/direct-message.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const peerId = parseIdParam((await context.params).id, "user id");
    return jsonSuccess(await listDirectMessages(user.user_id, peerId));
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const peerId = parseIdParam((await context.params).id, "user id");
    const body = parseBody(meetingChatMessageSchema, await readJson(request));
    return jsonSuccess(
      await createDirectMessage(user.user_id, peerId, body.message),
      201
    );
  });
}
