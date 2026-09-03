import type { DirectoryMember, Workspace, WorkspaceMember } from "@/app/types";
import { getAvatarColor, initialsFromName } from "@/app/lib/avatar";
import { toUserId } from "@/lib/user-id";

export function workspaceNumericId(
  workspace?: Pick<Workspace, "id" | "dbId"> | null
): number | undefined {
  if (!workspace) return undefined;
  if (
    typeof workspace.dbId === "number" &&
    Number.isInteger(workspace.dbId) &&
    workspace.dbId > 0
  ) {
    return workspace.dbId;
  }
  if (/^\d+$/.test(workspace.id)) {
    const id = Number(workspace.id);
    if (id > 0) return id;
  }
  return undefined;
}

export function parsePositiveId(value: string | number | null | undefined): number | undefined {
  const id = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(id) || id <= 0) return undefined;
  return id;
}

export function workspaceMemberToDirectory(
  member: WorkspaceMember
): DirectoryMember | null {
  const userId = toUserId(member.userId) ?? toUserId(member.id);
  if (!userId) return null;
  return {
    id: String(userId),
    userId,
    name: member.name,
    email: member.email,
    initials: initialsFromName(member.name),
    color: getAvatarColor(userId, member.email),
    role: member.role,
    profileImage: member.profileImage ?? null,
  };
}
