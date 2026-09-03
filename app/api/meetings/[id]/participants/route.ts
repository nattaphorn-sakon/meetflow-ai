import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { addMemberSchema } from "@/lib/validation";
import {
  addMeetingParticipant,
  assertMeetingAccess,
  listActiveRoomParticipants,
  listMeetingParticipants,
} from "@/services/meeting.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    await assertMeetingAccess(meetingId, user.user_id);
    const scope = new URL(request.url).searchParams.get("scope");
    if (scope === "room") {
      return jsonSuccess(await listActiveRoomParticipants(meetingId));
    }
    return jsonSuccess(await listMeetingParticipants(meetingId));
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    const body = parseBody(addMemberSchema, await readJson(request));
    return jsonSuccess(
      await addMeetingParticipant(meetingId, user.user_id, body.user_id),
      201
    );
  });
}
