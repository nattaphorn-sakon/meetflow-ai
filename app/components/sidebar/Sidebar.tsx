"use client";

import Image from "next/image";
import Link from "next/link";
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
  Shield,
} from "lucide-react";

import SidebarItem from "./SidebarItem";
import UserMenu from "./UserMenu";
import WorkspaceAvatar from "@/app/components/ui/WorkspaceAvatar";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { getUserInitials } from "@/app/lib/avatar";

export default function Sidebar() {
  const pathname = usePathname();
  const { unreadCount, activeWorkspace } = useApp();
  const { user, logout } = useAuth();
  const firstName = user?.firstName ?? "";
  const lastName = user?.lastName ?? "";
  const email = user?.email ?? "";
  const initials = getUserInitials({ firstName, lastName, name: `${firstName} ${lastName}` });

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-[var(--mf-border)] bg-[var(--mf-card)]">
      <Link
        href="/dashboard"
        className="flex items-center gap-2.5 border-b border-[var(--mf-border)] px-5 py-4"
      >
        <Image src="/images/logo.png" alt="logo" width={42} height={30} />
        <span className="-ml-1.5 text-lg font-semibold text-[var(--mf-text)]">
          MeetFlow
        </span>
        <span className="ml-auto inline-flex items-center justify-center rounded-md bg-[#EEF4FF] px-2.5 py-1 text-sm font-medium text-[#4F7DFF]">
          AI
        </span>
      </Link>

      <div className="px-4 pt-4">
        <Link
          href="/workspace"
          className="flex items-center gap-2.5 rounded-xl bg-[var(--mf-subtle)] px-3 py-2"
        >
          <WorkspaceAvatar
            workspaceId={activeWorkspace?.id}
            workspaceName={activeWorkspace?.name ?? "Workspace"}
            imageUrl={activeWorkspace?.imageUrl}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
          />
          <span className="truncate text-sm font-medium text-[var(--mf-text)]">
            {activeWorkspace?.name ?? "No workspace"}
          </span>
        </Link>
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
          active={pathname.startsWith("/workspace")}
        />
        <SidebarItem
          href="/projects"
          title="Projects"
          icon={FolderKanban}
          active={pathname.startsWith("/projects")}
        />
        <SidebarItem
          href="/meetings"
          title="Meetings"
          icon={Video}
          active={pathname.startsWith("/meetings")}
        />
        <SidebarItem
          href="/tasks"
          title="Tasks"
          icon={CheckSquare}
          active={pathname.startsWith("/tasks")}
        />
        <SidebarItem
          href="/reports"
          title="Reports"
          icon={FileText}
          active={pathname.startsWith("/reports")}
        />
        <SidebarItem
          href="/search"
          title="Search"
          icon={Search}
          active={pathname.startsWith("/search")}
        />
        <SidebarItem
          href="/notifications"
          title={unreadCount > 0 ? `Notifications (${unreadCount})` : "Notifications"}
          icon={Bell}
          active={pathname.startsWith("/notifications")}
        />
        {user?.role === "admin" && (
          <SidebarItem
            href="/admin"
            title="Admin"
            icon={Shield}
            active={pathname.startsWith("/admin")}
          />
        )}
      </nav>

      <UserMenu
        name={`${firstName} ${lastName}`.trim() || "Account"}
        email={email}
        initials={initials}
        avatarUrl={user?.profileImage}
        userId={user?.userId}
        onLogout={logout}
      />
    </aside>
  );
}
