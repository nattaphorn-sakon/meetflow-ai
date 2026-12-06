
import { jsonSuccess } from "@/lib/api-response";

import {
  requireAuth,
  routeHandler,
  parseIdParam,
} from "@/lib/http";

import {
  getMediaAnalysis,
  generateMediaAnalysis,
} from "../../../../../services/media-ai.service";

export const runtime = "nodejs";

export const maxDuration = 300;

type RouteContext = {
  params: Promise<{ id: string }>;
};

// Read saved AI results
export async function GET(
  _request: Request,
  context: RouteContext
) {
  return routeHandler(async () => {
    const user = await requireAuth();

    const mediaId = parseIdParam(
      (await context.params).id,
      "media id"
    );

    const result = await getMediaAnalysis(
      mediaId,
      user.user_id
    );

    return jsonSuccess(result);
  });
}

// Generate summary and action items
export async function POST(
  _request: Request,
  context: RouteContext
) {
  return routeHandler(async () => {
    const user = await requireAuth();

    const mediaId = parseIdParam(
      (await context.params).id,
      "media id"
    );

    const result =
      await generateMediaAnalysis(
        mediaId,
        user.user_id
      );

    return jsonSuccess(result);
  });
}
