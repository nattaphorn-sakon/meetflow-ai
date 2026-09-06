import { getAvatarColor } from "@/app/lib/avatar";
import { formatMeetingDate } from "@/app/lib/time";
import { toUserId } from "@/lib/user-id";

export { toUserId, sameUserId, uniqueUserIds } from "@/lib/user-id";

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export {
  initialsFromName,
  getAvatarColor,
  getUserInitials,
} from "@/app/lib/avatar";

export function colorFromName(name: string): string {
  return getAvatarColor(undefined, name);
}

export function parseRouteId(
  value: string | string[] | number | null | undefined
): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return toUserId(raw);
}

export function formatDueLabel(isoDate: string): string {
  if (!isoDate) return "TBD";
  const raw = isoDate.trim();
  if (
    !raw ||
    raw === "TBD" ||
    raw.startsWith("0000-00-00") ||
    /^0+$/.test(raw.replace(/[-/]/g, ""))
  ) {
    return "TBD";
  }
  return formatMeetingDate(raw) || "TBD";
}

export function isoDateOnly(value?: string | null): string {
  const match = String(value ?? "").trim().match(/^(\d{4}-\d{2}-\d{2})/);
  if (!match) return "";
  if (match[1].startsWith("0000")) return "";
  return match[1];
}
