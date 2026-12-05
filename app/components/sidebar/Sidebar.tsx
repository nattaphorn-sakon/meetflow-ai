"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  FolderKanban,
  Video,
  Sparkles,
  CheckSquare,
  FileText,
  Search,
  Bell,
  MessageCircle,
  Shield,
  X,
} from "lucide-react";

import SidebarItem from "./SidebarItem";
import UserMenu from "./UserMenu";
import WorkspaceSwitcher from "./WorkspaceSwitcher";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { useRealtime } from "@/app/context/RealtimeContext";
import { getUserInitials } from "@/app/lib/avatar";

type SidebarProps = {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

export default function Sidebar({
  mobileOpen = false,
  onMobileClose,
}: SidebarProps) {
  const pathname = usePathname();
  const { unreadCount } = useApp();
  const { unreadDirectMessageCount } = useRealtime();
  const { user, logout } = useAuth();
  const firstName = user?.firstName ?? "";
  const lastName = user?.lastName ?? "";
  const email = user?.email ?? "";
  const initials = getUserInitials({
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
  });

  return (
    <>
      <button
        type="button"
        className={`fixed inset-0 z-40 bg-slate-900/40 transition-opacity duration-200 lg:hidden ${
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        aria-label="Close menu overlay"
        aria-hidden={!mobileOpen}
        onClick={onMobileClose}
      />

      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 max-w-[85vw] flex-col border-r border-[var(--mf-border)] bg-[var(--mf-card)] shadow-xl transition-transform duration-200 ease-out lg:z-30 lg:max-w-none lg:translate-x-0 lg:shadow-none ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--mf-border)] px-5 py-4">
          <Link
            href="/dashboard"
            onClick={onMobileClose}
            className="flex min-w-0 flex-1 items-center gap-2.5"
          >
            <Image src="/images/logo.png" alt="logo" width={42} height={30} />
            <span className="-ml-1.5 text-lg font-semibold text-[var(--mf-text)]">
              MeetFlow
            </span>
            <span className="ml-auto inline-flex items-center justify-center rounded-md bg-[#EEF4FF] px-2.5 py-1 text-sm font-medium text-[#4F7DFF]">
              AI
            </span>
          </Link>
          <button
            type="button"
            onClick={onMobileClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <WorkspaceSwitcher />

        <nav className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto px-4">
          <SidebarItem
            href="/dashboard"
            title="Dashboard"
            icon={LayoutDashboard}
            active={pathname === "/dashboard"}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/workspace"
            title="Workspace"
            icon={Briefcase}
            active={pathname.startsWith("/workspace")}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/projects"
            title="Projects"
            icon={FolderKanban}
            active={pathname.startsWith("/projects")}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/meetings"
            title="Meetings"
            icon={Video}
            active={pathname.startsWith("/meetings")}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/ai-studio"
            title="AI Studio"
            icon={Sparkles}
            active={pathname.startsWith("/ai-studio")}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/tasks"
            title="Tasks"
            icon={CheckSquare}
            active={pathname.startsWith("/tasks")}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/reports"
            title="Reports"
            icon={FileText}
            active={pathname.startsWith("/reports")}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/chat"
            title="Chat"
            icon={MessageCircle}
            active={pathname.startsWith("/chat")}
            badge={unreadDirectMessageCount}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/notifications"
            title="Notifications"
            icon={Bell}
            active={pathname.startsWith("/notifications")}
            badge={unreadCount}
            onNavigate={onMobileClose}
          />
          <SidebarItem
            href="/search"
            title="Search"
            icon={Search}
            active={pathname.startsWith("/search")}
            onNavigate={onMobileClose}
          />
          {user?.role === "admin" && (
            <SidebarItem
              href="/admin"
              title="Admin"
              icon={Shield}
              active={pathname.startsWith("/admin")}
              onNavigate={onMobileClose}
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
    </>
  );
}
