import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseOptionalPositiveInt,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { createMeetingSchema } from "@/lib/validation";
import { createMeeting, listMeetingsForUser } from "@/services/meeting.service";
import { assertWorkspaceAccess } from "@/services/workspace.service";

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseOptionalPositiveInt(
      new URL(request.url).searchParams.get("workspace_id")
    );
    if (!workspaceId) {
      return jsonSuccess([]);
    }
    await assertWorkspaceAccess(workspaceId, user.user_id);
    return jsonSuccess(await listMeetingsForUser(user.user_id, workspaceId));
  });
}

export async function POST(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const body = parseBody(createMeetingSchema, await readJson(request));
    console.info("[CREATE MEETING]", {
      currentUserId: user.user_id,
      participantIds: body.participant_ids,
      title: body.title,
    });
    const meeting = await createMeeting(user.user_id, body);
    return jsonSuccess(meeting, 201);
  });
}
