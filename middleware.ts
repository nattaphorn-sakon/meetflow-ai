import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { homePathForRole, roleFromAuthToken } from "@/lib/home-path";

const AUTH_COOKIE = "meetflow_token";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/workspace",
  "/projects",
  "/meetings",
  "/tasks",
  "/reports",
  "/search",
  "/notifications",
  "/chat",
  "/profile",
  "/settings",
  "/admin",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password";

  const role = token ? roleFromAuthToken(token) : null;

  if (isProtectedPath(pathname) && !role) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    if (token && !role) {
      response.cookies.set(AUTH_COOKIE, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        maxAge: 0,
      });
    }
    return response;
  }

  if (isAuthPage && role) {
    return NextResponse.redirect(new URL(homePathForRole(role), request.url));
  }

  if (role === "admin" && pathname === "/profile") {
    return NextResponse.redirect(new URL("/admin/profile", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/workspace",
    "/workspace/:path*",
    "/projects",
    "/projects/:path*",
    "/meetings",
    "/meetings/:path*",
    "/tasks",
    "/tasks/:path*",
    "/reports",
    "/reports/:path*",
    "/search",
    "/search/:path*",
    "/notifications",
    "/notifications/:path*",
    "/chat",
    "/chat/:path*",
    "/profile",
    "/profile/:path*",
    "/settings",
    "/settings/:path*",
    "/admin",
    "/admin/:path*",
    "/login",
    "/register",
    "/forgot-password",
  ],
};
