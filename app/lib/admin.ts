export type AdminUser = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  role: string;
  display_role: "Admin" | "Owner" | "User";
  status: "active" | "inactive";
  online: boolean;
  created_at: string;
  meetings: number;
};

export type AdminActivityStatus = "online" | "offline" | "banned";

export function adminActivityStatus(
  user: Pick<AdminUser, "status" | "online">
): AdminActivityStatus {
  if (user.status === "inactive") return "banned";
  return user.online ? "online" : "offline";
}

export function formatJoinedDate(value: string, withYear = false): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

export function roleBadgeClass(role: string): string {
  if (role === "Owner") {
    return "bg-amber-50 text-amber-600 border-amber-100";
  }
  if (role === "Admin") {
    return "bg-blue-50 text-blue-600 border-blue-100";
  }
  return "bg-gray-50 text-gray-600 border-gray-200";
}
