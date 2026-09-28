import type { AuthUser } from "@/app/types";
import { resolveIanaTimeZone } from "@/app/lib/auth";
import { mergeUserSettings } from "@/app/lib/settings";
import type { ClientUser } from "@/app/lib/api-client";

export function splitFullName(fullName: string): {
  firstName: string;
  lastName: string;
} {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
}

export function toAuthUser(user: ClientUser, previous?: AuthUser | null): AuthUser {
  const names = splitFullName(user.full_name);
  return {
    id: String(user.user_id),
    userId: user.user_id,
    email: user.email,
    firstName: names.firstName,
    lastName: names.lastName,
    fullName: user.full_name,
    profileImage: user.profile_image ?? null,
    role: user.role === "admin" ? "admin" : previous?.role === "admin" ? "admin" : "user",
    jobTitle: user.job_title ?? "",
    timezone: resolveIanaTimeZone(user.timezone),
    settings: mergeUserSettings(previous?.settings),
  };
}
