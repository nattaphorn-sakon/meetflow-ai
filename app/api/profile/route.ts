import { jsonSuccess } from "@/lib/api-response";
import { parseBody, readJson, requireAuth, routeHandler } from "@/lib/http";
import { profilePatchSchema } from "@/lib/validation";
import { ensureUsersProfileColumns } from "@/lib/schema";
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

export async function GET() {
  return routeHandler(async () => {
    await ensureUsersProfileColumns();
    const user = await requireAuth();
    return jsonSuccess(toProfilePayload(user));
  });
}

export async function PATCH(request: Request) {
  return routeHandler(async () => {
    await ensureUsersProfileColumns();
    const user = await requireAuth();
    const body = parseBody(profilePatchSchema, await readJson(request));
    const firstName = (body.first_name ?? body.firstName ?? "").trim();
    const lastName = (body.last_name ?? body.lastName ?? "").trim();
    const fromParts = `${firstName} ${lastName}`.trim();
    const full_name = (body.full_name ?? fromParts).trim();
    if (!full_name) {
      return jsonSuccess(toProfilePayload(user));
    }
    const updated = await updateCurrentUserProfile(user, {
      full_name,
      job_title: body.job_title ?? body.jobTitle ?? "",
      timezone: resolveIanaTimeZone(body.timezone),
    });
    return jsonSuccess(toProfilePayload(updated));
  });
}
