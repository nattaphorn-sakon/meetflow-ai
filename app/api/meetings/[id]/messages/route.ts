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
  createMeetingChatMessage,
  listMeetingChatMessages,
} from "@/services/meeting-chat.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    return jsonSuccess(await listMeetingChatMessages(meetingId, user.user_id));
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    const body = parseBody(meetingChatMessageSchema, await readJson(request));
    return jsonSuccess(
      await createMeetingChatMessage(meetingId, user.user_id, body.message),
      201
    );
  });
}
