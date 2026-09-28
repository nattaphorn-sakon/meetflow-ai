"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { useAuth } from "@/app/context/AuthContext";
import { homePathForRole } from "@/lib/home-path";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/workspace",
  "/projects",
  "/meetings",
  "/tasks",
  "/reports",
  "/search",
  "/notifications",
  "/profile",
  "/settings",
  "/admin",
];

function isProtected(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isAuthPage(pathname: string) {
  return (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password"
  );
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, logout } = useAuth();

  useEffect(() => {
    if (!ready) return;
    if (isProtected(pathname) && !user) {
      void logout().then(() => {
        router.replace("/login");
      });
      return;
    }
    if (isAuthPage(pathname) && user) {
      router.replace(homePathForRole(user.role));
    }
  }, [ready, user, pathname, router, logout]);

  return <>{children}</>;
}
