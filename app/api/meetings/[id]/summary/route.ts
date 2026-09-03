import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { summarySchema } from "@/lib/validation";
import {
  getMeetingSummary,
  upsertMeetingSummary,
} from "@/services/meeting.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    return jsonSuccess(
      await getMeetingSummary(
        parseIdParam((await context.params).id, "meeting id"),
        user.user_id
      )
    );
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    const body = parseBody(summarySchema, await readJson(request));
    return jsonSuccess(
      await upsertMeetingSummary(meetingId, user.user_id, body),
      201
    );
  });
}
