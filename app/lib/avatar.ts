export const AVATAR_COLORS = [
  "#3B5BFF",
  "#22C55E",
  "#A855F7",
  "#F97316",
  "#EC4899",
  "#14B8A6",
  "#EAB308",
  "#6366F1",
  "#EF4444",
  "#06B6D4",
];

export function getAvatarColor(
  userId?: number | string | null,
  email?: string | null
): string {
  const colors = AVATAR_COLORS;

  if (userId !== undefined && userId !== null && userId !== "") {
    const numericId = Number(userId);
    if (!Number.isNaN(numericId)) {
      return colors[Math.abs(numericId) % colors.length];
    }
  }

  const value = email || "";
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function getUserInitials(input: {
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}): string {
  const first = (input.firstName ?? "").trim();
  const last = (input.lastName ?? "").trim();
  if (first || last) {
    const letters = `${first[0] ?? ""}${last[0] ?? ""}`;
    return normalizeInitials(letters) || "?";
  }
  return initialsFromName(input.name ?? "");
}

export function getWorkspaceInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts[0].length <= 3) {
    return normalizeInitials(parts[0].slice(0, 2)) || "?";
  }
  return initialsFromName(name);
}

export function getWorkspaceColor(
  workspaceId?: number | string | null,
  workspaceName?: string | null
): string {
  return getAvatarColor(workspaceId, workspaceName);
}

export function initialsFromName(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2);
  return normalizeInitials(letters) || "?";
}

function normalizeInitials(value: string): string {
  if (!value) return "";
  return /[a-z]/i.test(value) ? value.toUpperCase() : value;
}
