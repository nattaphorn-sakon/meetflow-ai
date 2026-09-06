import { getAvatarColor, initialsFromName } from "@/app/lib/avatar";
import type { DirectoryMember, ProjectMember } from "@/app/types";
import { toUserId } from "@/lib/user-id";

function projectMemberToDirectory(
  member: ProjectMember
): DirectoryMember | null {
  const userId = toUserId(member.userId);
  if (!userId) return null;
  return {
    id: String(userId),
    userId,
    name: member.name,
    email: member.email ?? "",
    initials: member.initials || initialsFromName(member.name),
    color: member.color || getAvatarColor(userId, member.email),
    role: member.role,
    profileImage: member.profileImage ?? null,
  };
}

export function assigneeCandidates(
  directory: DirectoryMember[],
  project?: { members?: ProjectMember[] } | null
): DirectoryMember[] {
  const workspaceMembers = directory.filter((member) => toUserId(member.userId));
  const mappedProjectMembers = (project?.members ?? [])
    .map(projectMemberToDirectory)
    .filter((member): member is DirectoryMember => member !== null);

  if (mappedProjectMembers.length > 0) {
    if (workspaceMembers.length === 0) return mappedProjectMembers;
    const workspaceIds = new Set(
      workspaceMembers
        .map((member) => toUserId(member.userId))
        .filter((id): id is number => Boolean(id))
    );
    return mappedProjectMembers.filter((member) =>
      workspaceIds.has(toUserId(member.userId) ?? -1)
    );
  }
  return workspaceMembers;
}

export function withCurrentAssignee(
  members: DirectoryMember[],
  current?: {
    userId?: number | null;
    name?: string | null;
    email?: string | null;
    initials?: string;
    color?: string;
    profileImage?: string | null;
  } | null
): DirectoryMember[] {
  const userId = toUserId(current?.userId);
  if (!userId) return members;
  if (members.some((member) => toUserId(member.userId) === userId)) {
    return members;
  }
  const name = (current?.name ?? "").trim() || "Unknown";
  return [
    ...members,
    {
      id: String(userId),
      userId,
      name,
      email: current?.email ?? "",
      initials: current?.initials || initialsFromName(name),
      color: current?.color || getAvatarColor(userId, current?.email),
      role: "Member",
      profileImage: current?.profileImage ?? null,
    },
  ];
}
