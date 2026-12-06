import { jsonSuccess } from "@/lib/api-response";

import {
  requireAuth,
  routeHandler,
  parseIdParam,
} from "@/lib/http";

import {
  getRecordingWithTranscript,
} from "../../../../services/media-transcription.service";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  return routeHandler(async () => {
    const user = await requireAuth();

    const mediaId = parseIdParam(
      (await context.params).id,
      "media id"
    );

    const result =
      await getRecordingWithTranscript(
        mediaId,
        user.user_id
      );

    return jsonSuccess(result);
  });
}