"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import AppStatusBanner from "@/app/components/AppStatusBanner";
import Topbar from "@/app/components/navbar/Topbar";
import Sidebar from "@/app/components/sidebar/Sidebar";

type AppShellProps = {
  children: React.ReactNode;
  /** When false, skip the workspace status banner (default true). */
  showStatusBanner?: boolean;
  /** Main padding / overflow variants for pages that need a full-bleed content area. */
  mainClassName?: string;
};

export default function AppShell({
  children,
  showStatusBanner = true,
  mainClassName,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileNavOpen]);

  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden lg:ml-64">
        <Topbar onMenuClick={() => setMobileNavOpen(true)} />

        <main
          className={
            mainClassName ??
            "w-full min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6"
          }
        >
          {showStatusBanner ? <AppStatusBanner /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
