import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { patchMeetingSchema } from "@/lib/validation";
import {
  deleteMeeting,
  getMeetingForUser,
  updateMeeting,
} from "@/services/meeting.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    return jsonSuccess(
      await getMeetingForUser(
        parseIdParam((await context.params).id, "meeting id"),
        user.user_id
      )
    );
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    const body = parseBody(patchMeetingSchema, await readJson(request));
    return jsonSuccess(await updateMeeting(meetingId, user.user_id, body));
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    await deleteMeeting(
      parseIdParam((await context.params).id, "meeting id"),
      user.user_id
    );
    return jsonSuccess({ deleted: true });
  });
}
