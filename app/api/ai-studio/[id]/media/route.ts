import { createReadStream } from "fs";
import { stat } from "fs/promises";
import { Readable } from "stream";
import path from "path";
import { NextResponse } from "next/server";

import {
  requireAuth,
  routeHandler,
  parseIdParam,
  HttpError,
} from "@/lib/http";

import {
  getMediaForUser,
  MEDIA_STORAGE_DIR,
} from "../../../../../services/media.service";

export const runtime = "nodejs";

export async function GET(
  request: Request,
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

    const recording = await getMediaForUser(
      mediaId,
      user.user_id
    );

    const storedName = String(recording.file_path);

    if (
      !/^[a-f0-9-]{36}\.(mp4|mov|webm|mp3|wav|m4a)$/i.test(
        storedName
      )
    ) {
      throw new HttpError(404, "Media file not found.");
    }

    const filePath = path.join(
      MEDIA_STORAGE_DIR,
      storedName
    );

    const fileStats = await stat(filePath).catch(
      () => null
    );

    if (!fileStats || !fileStats.isFile()) {
      throw new HttpError(404, "Media file not found.");
    }

    const fileSize = fileStats.size;

    if (fileSize === 0) {
      throw new HttpError(404, "Media file is empty.");
    }

    const contentType =
      recording.mime_type || "application/octet-stream";

    const range = request.headers.get("range");

    const headers = new Headers({
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });

    const invalidRange = () => {
      return new NextResponse(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${fileSize}`,
        },
      });
    };

    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);

      if (!match || (!match[1] && !match[2])) {
        return invalidRange();
      }

      let start: number;
      let end: number;

      if (!match[1]) {
        const suffixLength = Number(match[2]);

        if (
          !Number.isSafeInteger(suffixLength) ||
          suffixLength <= 0
        ) {
          return invalidRange();
        }

        start = Math.max(0, fileSize - suffixLength);
        end = fileSize - 1;

      } else {
        start = Number(match[1]);

        end = match[2]
          ? Math.min(Number(match[2]), fileSize - 1)
          : fileSize - 1;
      }

      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        end < start ||
        start >= fileSize
      ) {
        return invalidRange();
      }

      const stream = createReadStream(filePath, {
        start,
        end,
      });

      headers.set(
        "Content-Range",
        `bytes ${start}-${end}/${fileSize}`
      );

      headers.set(
        "Content-Length",
        String(end - start + 1)
      );

      return new NextResponse(
        Readable.toWeb(stream) as ReadableStream<Uint8Array>,
        {
          status: 206,
          headers,
        }
      );
    }

    const stream = createReadStream(filePath);

    headers.set(
      "Content-Length",
      String(fileSize)
    );

    return new NextResponse(
      Readable.toWeb(stream) as ReadableStream<Uint8Array>,
      {
        status: 200,
        headers,
      }
    );
  });
}