import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

export const PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_IMAGE_SIZE = 512;

export const PROFILE_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export function sniffImageMime(buffer: Buffer): string | null {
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

export async function removeStoredProfileImage(url: string | null | undefined) {
  if (
    !url ||
    !url.startsWith("/uploads/profiles/") ||
    url.includes("..")
  ) {
    return;
  }
  const filePath = path.join(process.cwd(), "public", url.replace(/^\//, ""));
  await unlink(filePath).catch(() => undefined);
}

export async function saveProfileImageFile(
  userId: number,
  buffer: Buffer,
  mime: string
): Promise<string> {
  const dir = path.join(process.cwd(), "public", "uploads", "profiles");
  await mkdir(dir, { recursive: true });

  let output = buffer;
  let ext = PROFILE_IMAGE_TYPES[mime] ?? ".jpg";
  try {
    const sharp = (await import("sharp")).default;
    output = await sharp(buffer)
      .rotate()
      .resize(PROFILE_IMAGE_SIZE, PROFILE_IMAGE_SIZE, {
        fit: "cover",
        position: "centre",
        withoutEnlargement: false,
      })
      .webp({ quality: 90 })
      .toBuffer();
    ext = ".webp";
  } catch {
    // Keep the original high-resolution bytes if sharp is unavailable.
  }

  const filename = `user-${userId}-${Date.now()}${ext}`;
  await writeFile(path.join(dir, filename), output);
  return `/uploads/profiles/${filename}`;
}
