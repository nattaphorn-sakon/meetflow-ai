"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  FolderKanban,
  Video,
  CheckSquare,
  FileText,
  Search,
  Bell,
} from "lucide-react";

import SidebarItem from "./SidebarItem";
import UserMenu from "./UserMenu";

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-[#E5E7EB] bg-white">

      <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] px-5 py-4">

        <Image
          src="/images/logo.png"
          alt="logo"
          width={42}
          height={30}
        />

        <span className="-ml-1.5 text-lg font-semibold text-[#111827]">
    MeetFlow
  </span>

  <span className="ml-auto inline-flex items-center justify-center rounded-md bg-[#EEF4FF] px-2.5 py-1 text-sm font-medium text-[#4F7DFF]">
    AI
  </span>

      </div>

      <div className="px-4 pt-4">

        <div className="flex items-center gap-2.5 rounded-xl bg-gray-100 px-3 py-2">

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-600 text-sm font-semibold text-white">
            A
          </div>

          <span className="truncate text-sm font-medium text-[#111827]">
            Acme Corp
          </span>

        </div>

      </div>

      <nav className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto px-4">

        <SidebarItem
          href="/dashboard"
          title="Dashboard"
          icon={LayoutDashboard}
          active={pathname === "/dashboard"}
        />

        <SidebarItem
          href="/workspace"
          title="Workspace"
          icon={Briefcase}
          active={pathname === "/workspace"}
        />

        <SidebarItem
          href="/projects"
          title="Projects"
          icon={FolderKanban}
          active={pathname === "/projectse"}
        />

        <SidebarItem
          href="/meetings"
          title="Meetings"
          icon={Video}
          active={pathname === "/meetings"}
        />

        <SidebarItem
          href="/tasks"
          title="Tasks"
          icon={CheckSquare}
          active={pathname === "/tasks"}
        />

        <SidebarItem
          href="/reports"
          title="Reports"
          icon={FileText}
          active={pathname === "/reports"}
        />

        <SidebarItem
          href="/search"
          title="Search"
          icon={Search}
          active={pathname === "/search"}
        />

        <SidebarItem
          href="/notifications"
          title="Notifications"
          icon={Bell}
          active={pathname === "/notifications"}
        />

      </nav>

      <UserMenu />

    </aside>
  );
}
