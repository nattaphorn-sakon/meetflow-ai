"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Search, Bell, Plus, Command } from "lucide-react";

import UserAvatar from "@/app/components/ui/UserAvatar";
import BackButton from "@/app/components/BackButton";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { getUserInitials } from "@/app/lib/avatar";
import { shouldShowBackButton } from "@/app/lib/navigation-history";

export default function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { unreadCount } = useApp();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const firstName = user?.firstName ?? "";
  const lastName = user?.lastName ?? "";
  const initials = getUserInitials({
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
  });

  const getPageTitle = () => {
    if (pathname.startsWith("/workspace")) return "Workspace";
    if (pathname.startsWith("/projects")) return "Projects";
    if (pathname.startsWith("/meetings")) return "Meetings";
    if (pathname.startsWith("/tasks")) return "Tasks";
    if (pathname.startsWith("/reports")) return "Reports";
    if (pathname.startsWith("/search")) return "Search";
    if (pathname.startsWith("/notifications")) return "Notifications";
    if (pathname.startsWith("/chat")) return "Chat";
    if (pathname.startsWith("/profile")) return "Profile";
    if (pathname.startsWith("/settings")) return "Settings";
    if (pathname.startsWith("/dashboard")) return "Dashboard";
    return "Dashboard";
  };

  return (
    <header className="flex h-[72px] shrink-0 items-center justify-between gap-4 border-b border-[var(--mf-border)] bg-[var(--mf-card)] px-6">
      <div className="flex min-w-0 items-center gap-2">
        <BackButton label="Back" />
        {shouldShowBackButton(pathname) ? null : (
          <h1 className="truncate text-xl font-semibold text-[var(--mf-text)]">
            {getPageTitle()}
          </h1>
        )}
      </div>

      <div className="flex items-center gap-4">
        <form
          className="relative"
          onSubmit={(event) => {
            event.preventDefault();
            const next = query.trim();
            router.push(next ? `/search?q=${encodeURIComponent(next)}` : "/search");
          }}
        >
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Quick search..."
            className="h-10 w-[320px] rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] pl-10 pr-12 text-sm outline-none transition focus:border-[#3B5BFF] focus:ring-1 focus:ring-[#3B5BFF]/20"
          />
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center rounded-md bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500">
            <Command size={11} />
          </div>
        </form>

        <Link
          href="/meetings/new"
          className="flex h-10 items-center gap-2 rounded-xl bg-[#3B5BFF] px-4 text-sm font-semibold text-white shadow-sm shadow-blue-100/20 transition hover:bg-[#244BFF]"
        >
          <Plus size={16} />
          New Meeting
        </Link>

        <Link
          href="/notifications"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>

        <Link href="/profile" className="block">
          <UserAvatar
            profileLink={false}
            src={user?.profileImage}
            userId={user?.userId}
            email={user?.email}
            firstName={firstName}
            lastName={lastName}
            initials={initials}
            alt={`${firstName} ${lastName}`.trim()}
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
          />
        </Link>
      </div>
    </header>
  );
}
