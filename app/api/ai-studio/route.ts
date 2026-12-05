
import {
  jsonError,
  jsonSuccess,
} from "@/lib/api-response";

import {
  requireAuth,
  routeHandler,
} from "@/lib/http";

import {
  createMediaUpload,
  listMediaUploads,
} from "../../../services/media.service";

export const runtime = "nodejs";

const MAX_REQUEST_BYTES =
  101 * 1024 * 1024;

// GET: Recording history
export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();

    const params = new URL(
      request.url
    ).searchParams;

    const workspaceId = Number(
      params.get("workspace_id") ?? ""
    );

    if (
      !Number.isInteger(workspaceId) ||
      workspaceId <= 0
    ) {
      return jsonError(
        "A valid workspace is required.",
        400
      );
    }

    const recordings = await listMediaUploads(
      user.user_id,
      workspaceId
    );

    return jsonSuccess(recordings);
  });
}

// POST: Upload audio or video
export async function POST(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();

    const contentType =
      request.headers.get("content-type") || "";

    if (
      !contentType.includes("multipart/form-data")
    ) {
      return jsonError(
        "Multipart form data is required.",
        400
      );
    }

    const contentLength = Number(
      request.headers.get("content-length") || 0
    );

    if (contentLength > MAX_REQUEST_BYTES) {
      return jsonError(
        "Upload request is too large.",
        413
      );
    }

    const form = await request.formData();

    const file = form.get("file");

    const title = String(
      form.get("title") ?? ""
    );

    const workspaceId = Number(
      form.get("workspace_id") ?? ""
    );

    if (
      !(file instanceof File) ||
      file.size === 0
    ) {
      return jsonError(
        "Please choose a video or audio file.",
        400
      );
    }

    if (
      !Number.isInteger(workspaceId) ||
      workspaceId <= 0
    ) {
      return jsonError(
        "A valid workspace is required.",
        400
      );
    }

    const recording = await createMediaUpload(
      user.user_id,
      workspaceId,
      file,
      title
    );

    return jsonSuccess(recording, 201);
  });
}
