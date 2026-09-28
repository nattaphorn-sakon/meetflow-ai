import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

import { HttpError, requireAuth, routeHandler } from "@/lib/http";
import { mimeFromFilename, resolveUploadAbsolutePath } from "@/lib/uploaded-files";
import { assertCanReadUploadedFile } from "@/services/uploaded-file-access.service";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const parts = (await context.params).path;
    const absolute = resolveUploadAbsolutePath(parts);
    if (!absolute) {
      throw new HttpError(404, "File not found");
    }
    await assertCanReadUploadedFile(user.user_id, parts);
    try {
      const data = await readFile(absolute);
      return new NextResponse(data, {
        headers: {
          "Content-Type":
            mimeFromFilename(path.basename(absolute)) ||
            "application/octet-stream",
          "Cache-Control": "private, max-age=86400",
        },
      });
    } catch {
      throw new HttpError(404, "File not found");
    }
  });
}
