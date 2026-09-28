export const DEFAULT_TIMEZONE = "Asia/Bangkok";

export const PROFILE_TIMEZONES = [
  "Asia/Bangkok",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/Berlin",
  "Asia/Ho_Chi_Minh",
] as const;

const LEGACY_TIMEZONES: Record<string, string> = {
  "Eastern Time (UTC-5)": "America/New_York",
  "Pacific Time (UTC-8)": "America/Los_Angeles",
  "Central European Time (UTC+1)": "Europe/Berlin",
  "Indochina Time (UTC+7)": "Asia/Bangkok",
};

function isSupportedTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function resolveIanaTimeZone(value?: string | null): string {
  const raw = String(value ?? "").trim();
  if (!raw) return DEFAULT_TIMEZONE;
  const mapped = LEGACY_TIMEZONES[raw] ?? raw;
  if (isSupportedTimeZone(mapped)) return mapped;
  return DEFAULT_TIMEZONE;
}

export function isProfileTimezone(value: string): boolean {
  const zone = resolveIanaTimeZone(value);
  return (PROFILE_TIMEZONES as readonly string[]).includes(zone);
}
