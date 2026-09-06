import { jsonSuccess } from "@/lib/api-response";
import {
  HttpError,
  parseBody,
  readJson,
  routeHandler,
} from "@/lib/http";
import { meetingChatMessageSchema } from "@/lib/validation";
import { verifyInternalMeetingChatToken } from "@/lib/signaling-token";
import { createMeetingChatMessage } from "@/services/meeting-chat.service";

export async function POST(request: Request) {
  return routeHandler(async () => {
    const header = request.headers.get("authorization") || "";
    const token = header.replace(/^Bearer\s+/i, "").trim();
    const auth = verifyInternalMeetingChatToken(token);
    if (!auth) {
      throw new HttpError(401, "Unauthenticated");
    }
    const parsed = parseBody(meetingChatMessageSchema, await readJson(request));
    return jsonSuccess(
      await createMeetingChatMessage(auth.meeting_id, auth.user_id, parsed.message),
      201
    );
  });
}
