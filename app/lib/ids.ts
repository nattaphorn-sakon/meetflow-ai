import { getAvatarColor } from "@/app/lib/avatar";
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
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
