import { jsonSuccess } from "@/lib/api-response";

import {
  requireAuth,
  routeHandler,
  parseIdParam,
} from "@/lib/http";

import {
  transcribeMedia,
} from "../../../../../services/media-transcription.service";

export const runtime = "nodejs";

export const maxDuration = 1800;

export async function POST(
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

    const result = await transcribeMedia(
      mediaId,
      user.user_id
    );

    return jsonSuccess(result);
  });
}