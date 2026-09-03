"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

import { recordNavigation } from "@/app/lib/navigation-history";

export function NavigationTracker() {
  const pathname = usePathname();
  const previousPathname = useRef<string | null>(null);

  useEffect(() => {
    recordNavigation(pathname, previousPathname.current);
    previousPathname.current = pathname;
  }, [pathname]);

  return null;
}
