import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

import { jsonError, jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { fileMimeType } from "@/lib/uploaded-files";
import { createDirectMessage } from "@/services/direct-message.service";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".txt",
  ".csv",
  ".zip",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const peerId = parseIdParam((await context.params).id, "user id");
    const form = await request.formData();
    const file = form.get("file");
    const message = String(form.get("message") ?? "").trim();
    if (!(file instanceof File) || file.size === 0) {
      return jsonError("Please choose a file.", 400);
    }
    if (file.size > MAX_FILE_BYTES) {
      return jsonError("Each file must be 20 MB or smaller.", 400);
    }
    const extension = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return jsonError("This file type is not supported.", 400);
    }

    const directory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "direct-messages"
    );
    const storedName = `${randomUUID()}${extension}`;
    const storedPath = path.join(directory, storedName);
    await mkdir(directory, { recursive: true });
    await writeFile(storedPath, Buffer.from(await file.arrayBuffer()));
    try {
      const saved = await createDirectMessage(user.user_id, peerId, message, {
        url: `/uploads/direct-messages/${storedName}`,
        name: file.name,
        type: fileMimeType(file),
        size: file.size,
      });
      return jsonSuccess(saved, 201);
    } catch (error) {
      await unlink(storedPath).catch(() => undefined);
      throw error;
    }
  });
}
