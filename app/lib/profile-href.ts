export function memberProfileHref(
  userId: number,
  currentUserId?: number | null
): string {
  if (currentUserId && currentUserId === userId) return "/profile";
  return `/profile/${userId}`;
}
