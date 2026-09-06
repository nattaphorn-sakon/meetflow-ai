import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

import { jsonError, jsonSuccess } from "@/lib/api-response";
import { parseBody, readJson, requireAuth, routeHandler } from "@/lib/http";
import { attachmentSchema } from "@/lib/validation";
import {
  createAttachment,
  listAttachments,
} from "@/services/attachment.service";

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
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".fig",
]);

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = new URL(request.url).searchParams;
    const relatedId = Number(params.get("related_id") ?? "");
    return jsonSuccess(
      await listAttachments(user.user_id, {
        related_type: params.get("related_type") ?? undefined,
        related_id:
          Number.isInteger(relatedId) && relatedId > 0 ? relatedId : undefined,
      })
    );
  });
}

export async function POST(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const relatedType = String(form.get("related_type") ?? "");
      const relatedId = Number(form.get("related_id") ?? "");
      if (!(file instanceof File) || file.size === 0) {
        return jsonError("Please choose a file.", 400);
      }
      if (file.size > MAX_FILE_BYTES) {
        return jsonError("Each attachment must be 20 MB or smaller.", 400);
      }
      if (
        !["project", "meeting", "task"].includes(relatedType) ||
        !Number.isInteger(relatedId) ||
        relatedId <= 0
      ) {
        return jsonError("A valid attachment destination is required.", 400);
      }
      const extension = path.extname(file.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(extension)) {
        return jsonError("This file type is not supported.", 400);
      }

      const directory = path.join(process.cwd(), "public", "uploads", "attachments");
      const storedName = `${randomUUID()}${extension}`;
      const storedPath = path.join(directory, storedName);
      await mkdir(directory, { recursive: true });
      await writeFile(storedPath, Buffer.from(await file.arrayBuffer()));
      try {
        const attachment = await createAttachment(user.user_id, {
          file_name: file.name,
          file_url: `/uploads/attachments/${storedName}`,
          mime_type: file.type || "application/octet-stream",
          file_size: file.size,
          related_type: relatedType as "project" | "meeting" | "task",
          related_id: relatedId,
        });
        return jsonSuccess(attachment, 201);
      } catch (error) {
        await unlink(storedPath).catch(() => undefined);
        throw error;
      }
    }
    const body = parseBody(attachmentSchema, await readJson(request));
    return jsonSuccess(await createAttachment(user.user_id, body), 201);
  });
}
