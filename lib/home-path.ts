export function homePathForRole(role?: string | null): "/admin" | "/dashboard" {
  return role?.trim().toLowerCase() === "admin" ? "/admin" : "/dashboard";
}

export function roleFromAuthToken(token: string): string {
  try {
    const payload = token.split(".")[1];
    if (!payload) return "user";
    const padded = payload.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded);
    const json = decodeURIComponent(
      Array.from(binary, (char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`).join("")
    );
    const data = JSON.parse(json) as { role?: string };
    return data.role === "admin" ? "admin" : "user";
  } catch {
    return "user";
  }
}

export function postLoginPath(role: string, next?: string | null): string {
  const home = homePathForRole(role);
  if (home === "/admin") {
    if (next && next.startsWith("/admin")) return next;
    return "/admin";
  }
  if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/admin")) {
    return next;
  }
  return home;
}
