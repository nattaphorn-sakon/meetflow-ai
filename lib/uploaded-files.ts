import path from "path";

const ALLOWED_ROOTS = new Set([
  "profiles",
  "direct-messages",
  "workspaces",
  "attachments",
]);

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".zip": "application/zip",
};

export function mimeFromFilename(name: string): string | null {
  const ext = path.extname(name).toLowerCase();
  return MIME_BY_EXT[ext] ?? null;
}

export function isImageFilename(name: string): boolean {
  return (mimeFromFilename(name) ?? "").startsWith("image/");
}

export function fileMimeType(file: { type?: string; name: string }): string {
  const declared = (file.type || "").trim();
  if (declared && declared !== "application/octet-stream") return declared;
  return mimeFromFilename(file.name) || "application/octet-stream";
}

export function resolveUploadAbsolutePath(parts: string[]): string | null {
  if (parts.length !== 2) return null;
  const [root, filename] = parts;
  if (!ALLOWED_ROOTS.has(root)) return null;
  if (!filename || filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
    return null;
  }
  return path.join(process.cwd(), "public", "uploads", root, filename);
}
