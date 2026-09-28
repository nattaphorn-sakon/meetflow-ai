import { jsonError, jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { ensureUsersProfileColumns } from "@/lib/schema";
import {
  PROFILE_IMAGE_MAX_BYTES,
  PROFILE_IMAGE_TYPES,
  removeStoredProfileImage,
  saveProfileImageFile,
  sniffImageMime,
} from "@/lib/profile-image";
import { updateCurrentUserProfile } from "@/services/user.service";
import { resolveIanaTimeZone } from "@/app/lib/timezone";

function toProfilePayload(user: {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  job_title?: string | null;
  timezone?: string | null;
}) {
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    profile_image: user.profile_image,
    job_title: user.job_title ?? null,
    timezone: resolveIanaTimeZone(user.timezone),
  };
}

export async function POST(request: Request) {
  return routeHandler(async () => {
    await ensureUsersProfileColumns();
    const user = await requireAuth();
    const form = await request.formData();
    const file = form.get("file") ?? form.get("avatar") ?? form.get("image");
    if (!(file instanceof File)) {
      return jsonError("Please choose an image file.", 400);
    }
    if (file.size > PROFILE_IMAGE_MAX_BYTES) {
      return jsonError("Image must be 5 MB or smaller.", 400);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const mime = sniffImageMime(buffer);
    if (!mime || !PROFILE_IMAGE_TYPES[mime]) {
      return jsonError("Only JPEG, PNG, and WebP images are allowed.", 400);
    }
    const profile_image = await saveProfileImageFile(user.user_id, buffer, mime);
    const previous = user.profile_image;
    const updated = await updateCurrentUserProfile(user, { profile_image });
    await removeStoredProfileImage(previous);
    return jsonSuccess(toProfilePayload(updated));
  });
}

export async function DELETE() {
  return routeHandler(async () => {
    await ensureUsersProfileColumns();
    const user = await requireAuth();
    const previous = user.profile_image;
    const updated = await updateCurrentUserProfile(user, { profile_image: null });
    await removeStoredProfileImage(previous);
    return jsonSuccess(toProfilePayload(updated));
  });
}
