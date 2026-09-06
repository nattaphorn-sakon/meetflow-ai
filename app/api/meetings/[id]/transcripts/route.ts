import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { meetingTranscriptSchema } from "@/lib/validation";
import {
  listMeetingTranscripts,
  saveFinalTranscript,
} from "@/services/transcription.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const meetingId = parseIdParam((await context.params).id, "meeting id");
    const sessionDate = new URL(request.url).searchParams.get("date") ?? undefined;
    return jsonSuccess(
      await listMeetingTranscripts(meetingId, user.user_id, sessionDate)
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
    const body = parseBody(meetingTranscriptSchema, await readJson(request));
    return jsonSuccess(
      await saveFinalTranscript(meetingId, user.user_id, {
        text: body.text,
        startedAt: body.started_at,
        endedAt: body.ended_at,
      }),
      201
    );
  });
}
