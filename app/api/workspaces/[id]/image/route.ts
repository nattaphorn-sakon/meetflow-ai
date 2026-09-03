import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

import { jsonError, jsonSuccess } from "@/lib/api-response";
import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { ensureWorkspaceImageColumn } from "@/lib/schema";
import { updateWorkspaceImage } from "@/services/workspace.service";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function sniffMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

function localUploadPath(url: string | null): string | null {
  if (!url || !url.startsWith("/uploads/workspaces/") || url.includes("..")) {
    return null;
  }
  return path.join(process.cwd(), "public", url.replace(/^\//, ""));
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    await ensureWorkspaceImageColumn();
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    const form = await request.formData();
    const file = form.get("file") ?? form.get("image") ?? form.get("avatar");
    if (!(file instanceof File)) {
      return jsonError("Please choose an image file.", 400);
    }
    if (file.size > MAX_BYTES) {
      return jsonError("Image must be 5 MB or smaller.", 400);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const mime = sniffMime(buffer);
    if (!mime || !ALLOWED[mime]) {
      return jsonError("Only JPEG, PNG, and WebP images are allowed.", 400);
    }
    const ext = ALLOWED[mime];
    const filename = `workspace-${workspaceId}-${Date.now()}${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads", "workspaces");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), buffer);
    const image_url = `/uploads/workspaces/${filename}`;
    try {
      const { previous, workspace } = await updateWorkspaceImage(
        workspaceId,
        user.user_id,
        image_url
      );
      const oldPath = localUploadPath(previous);
      if (oldPath && previous !== image_url) {
        await unlink(oldPath).catch(() => undefined);
      }
      return jsonSuccess(workspace);
    } catch (error) {
      await unlink(path.join(dir, filename)).catch(() => undefined);
      throw error;
    }
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    await ensureWorkspaceImageColumn();
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    const { previous, workspace } = await updateWorkspaceImage(
      workspaceId,
      user.user_id,
      null
    );
    const oldPath = localUploadPath(previous);
    if (oldPath) {
      await unlink(oldPath).catch(() => undefined);
    }
    return jsonSuccess(workspace);
  });
}
