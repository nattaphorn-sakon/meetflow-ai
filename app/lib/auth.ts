import type { AuthUser, UserRole } from "@/app/types";
import { DEFAULT_USER_SETTINGS, mergeUserSettings } from "@/app/lib/settings";

const AUTH_KEY = "meetflow-auth-user";
const USERS_KEY = "meetflow-auth-users";
const SESSION_FLAG = "meetflow-auth-session";

export const DEFAULT_TIMEZONE = "Asia/Bangkok";

export const PROFILE_TIMEZONES = [
  "Asia/Bangkok",
  "Eastern Time (UTC-5)",
  "Pacific Time (UTC-8)",
  "Central European Time (UTC+1)",
  "Indochina Time (UTC+7)",
] as const;

export type ProfileFields = {
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  timezone: string;
};

export function resolveUserRole(
  user: Partial<Pick<AuthUser, "role">> | null | undefined
): UserRole {
  if (user?.role === "admin") return "admin";
  return "user";
}

export function withUserRole(user: AuthUser): AuthUser {
  return { ...user, role: resolveUserRole(user) };
}

export function withUserProfile(user: AuthUser): AuthUser {
  return withUserRole({
    ...user,
    jobTitle: user.jobTitle ?? "",
    timezone: user.timezone || DEFAULT_TIMEZONE,
    settings: mergeUserSettings(user.settings ?? DEFAULT_USER_SETTINGS),
  });
}

export function sanitizeProfileInput(input: ProfileFields): ProfileFields {
  return {
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: input.email.trim(),
    jobTitle: input.jobTitle.trim(),
    timezone: input.timezone.trim(),
  };
}

export function validateProfileInput(input: ProfileFields): string | null {
  const profile = sanitizeProfileInput(input);
  if (!profile.firstName) return "First name is required.";
  if (!profile.lastName) return "Last name is required.";
  if (!profile.email) return "Email address is required.";
  if (!isValidEmail(profile.email)) return "Enter a valid email address.";
  if (
    !PROFILE_TIMEZONES.includes(
      profile.timezone as (typeof PROFILE_TIMEZONES)[number]
    )
  ) {
    return "Select a valid timezone.";
  }
  return null;
}

export function isRememberedAuth(): boolean {
  if (typeof window === "undefined") return true;
  return sessionStorage.getItem(SESSION_FLAG) !== "1";
}

export function getRegisteredUsers(): AuthUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const users = raw ? (JSON.parse(raw) as AuthUser[]) : [];
    return users.map(withUserProfile);
  } catch {
    return [];
  }
}

export function saveRegisteredUsers(users: AuthUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getStoredAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const sessionOnly = sessionStorage.getItem(SESSION_FLAG) === "1";
    const raw = sessionOnly
      ? sessionStorage.getItem(AUTH_KEY)
      : localStorage.getItem(AUTH_KEY) ?? sessionStorage.getItem(AUTH_KEY);
    return raw ? withUserProfile(JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function persistAuthUser(user: AuthUser, remember: boolean): void {
  const payload = JSON.stringify(withUserProfile(user));
  if (remember) {
    localStorage.setItem(AUTH_KEY, payload);
    sessionStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem(SESSION_FLAG);
  } else {
    sessionStorage.setItem(AUTH_KEY, payload);
    sessionStorage.setItem(SESSION_FLAG, "1");
    localStorage.removeItem(AUTH_KEY);
  }
}

export function clearAuthUser(): void {
  localStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(SESSION_FLAG);
  ["token", "auth", "session", "user"].forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
