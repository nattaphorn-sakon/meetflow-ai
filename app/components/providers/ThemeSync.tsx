"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { useAuth } from "@/app/context/AuthContext";

export function ThemeSync() {
  const { user, ready } = useAuth();
  const { setTheme } = useTheme();
  const appliedUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!user?.settings) {
      appliedUserId.current = null;
      return;
    }
    if (appliedUserId.current === user.id) return;
    appliedUserId.current = user.id;
    setTheme(user.settings.theme);
    document.documentElement.lang =
      user.settings.language === "th" ? "th" : "en";
  }, [ready, user, setTheme]);

  return null;
}
