'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Users, Settings, FileText, User, LogOut, ChevronUp, Menu, X } from 'lucide-react';

import BackButton from '@/app/components/BackButton';
import UserAvatar from '@/app/components/ui/UserAvatar';
import { useAuth } from '@/app/context/AuthContext';
import { apiRequest } from '@/app/lib/api-client';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const allowed = ready && user?.role === "admin";
  const [operational, setOperational] = useState<boolean | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const profileActive = pathname.startsWith("/admin/profile");

  const closeAccountMenu = useCallback(() => {
    setAccountOpen(false);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (user?.role !== "admin") {
      router.replace('/dashboard');
    }
  }, [ready, user, router]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    (async () => {
      const result = await apiRequest<{ operational: boolean }>('/api/admin/health');
      if (cancelled) return;
      setOperational(Boolean(result.ok && result.data?.operational));
    })();
    return () => {
      cancelled = true;
    };
  }, [allowed]);

  useEffect(() => {
    if (!accountOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        closeAccountMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeAccountMenu();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [accountOpen, closeAccountMenu]);

  if (!allowed) {
    return null;
  }

  const getAdminPageTitle = () => {
    if (pathname.startsWith('/admin/users')) return 'User Management';
    if (pathname.startsWith('/admin/reports')) return 'Reports';
    if (pathname.startsWith('/admin/settings')) return 'Admin Settings';
    if (pathname.startsWith('/admin/profile')) return 'Profile';
    if (pathname === '/admin') return 'Dashboard';
    return 'Dashboard';
  };

  const navItems = [
    {
      name: 'Dashboard',
      href: '/admin',
      icon: LayoutDashboard,
    },
    {
      name: 'User Management',
      href: '/admin/users',
      icon: Users,
    },
    {
      name: 'Reports',
      href: '/admin/reports',
      icon: FileText,
    },
    {
      name: 'Settings',
      href: '/admin/settings',
      icon: Settings,
    },
  ];

  const sidebarContent = (
    <>
      <div>
        <div className="flex h-[72px] shrink-0 items-center border-b border-[#E5E7EB] px-6">
          <div className="flex w-full items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Image
                src="/images/logo.png"
                alt="MeetFlow Logo"
                width={40}
                height={40}
                className="h-10.5 w-10.5 object-contain shrink-0"
              />
              <span className="text-[18px] font-semibold tracking-tight text-[#111827]">
                MeetFlow
              </span>
            </div>
            <span className="rounded-md bg-[#EFF6FF] px-2.5 py-1 text-[14px] font-normal text-[#3B5BFF] shrink-0">
              AI
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 lg:hidden"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <nav className="space-y-1 p-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#3B5BFF]'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-[#111827]'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-[#3B5BFF]' : 'text-gray-500'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div ref={accountMenuRef} className="shrink-0 border-t border-[#E5E7EB] p-4">
        <button
          type="button"
          onClick={() => setAccountOpen((open) => !open)}
          aria-expanded={accountOpen}
          aria-haspopup="menu"
          className={`flex w-full cursor-pointer items-center justify-between rounded-xl p-2.5 transition-all ${
            accountOpen || profileActive
              ? "bg-[#EFF6FF]"
              : "bg-gray-50 hover:bg-gray-100"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar
              profileLink={false}
              src={user?.profileImage}
              name={
                `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() ||
                user?.fullName ||
                "Admin"
              }
              email={user?.email}
              userId={user?.userId}
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold text-white"
            />
            <div className="min-w-0 text-left">
              <p
                className={`truncate text-sm font-semibold ${
                  accountOpen || profileActive
                    ? "text-[#3B5BFF]"
                    : "text-[#111827]"
                }`}
              >
                {`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() ||
                  user?.fullName ||
                  "Admin"}
              </p>
              <p className="truncate text-xs text-gray-500">{user?.email}</p>
            </div>
          </div>
          <ChevronUp
            size={16}
            className={`shrink-0 text-gray-400 transition-transform duration-200 ${
              accountOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <div
          role="menu"
          aria-hidden={!accountOpen}
          className={`overflow-hidden transition-all duration-200 ease-in-out ${
            accountOpen ? "mt-2 max-h-48 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="space-y-0.5">
            <Link
              href="/admin/profile"
              role="menuitem"
              onClick={() => {
                closeAccountMenu();
                setMobileNavOpen(false);
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all ${
                profileActive
                  ? "bg-[#EFF6FF] font-semibold text-[#3B5BFF]"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <User
                size={16}
                className={profileActive ? "text-[#3B5BFF]" : "text-gray-500"}
              />
              Profile
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                closeAccountMenu();
                await logout();
                router.push("/login");
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-500 transition-all hover:bg-red-50"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F9FAFB]">
      <button
        type="button"
        className={`fixed inset-0 z-40 bg-slate-900/40 transition-opacity duration-200 lg:hidden ${
          mobileNavOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        aria-label="Close menu overlay"
        onClick={() => setMobileNavOpen(false)}
      />

      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-64 max-w-[85vw] flex-col justify-between border-r border-[#E5E7EB] bg-white transition-transform duration-200 ease-out lg:static lg:z-auto lg:max-w-none lg:translate-x-0 lg:shrink-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {sidebarContent}
      </aside>

      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB] bg-white px-3 sm:h-[72px] sm:px-6">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
            <BackButton />
            <h1 className="truncate text-lg font-semibold text-[#111827] sm:text-xl">
              {getAdminPageTitle()}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span
              className={`flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-[11px] font-medium sm:px-3 sm:text-xs ${
                operational === false
                  ? "border-rose-200 bg-rose-50 text-rose-600"
                  : "border-emerald-200 bg-emerald-50 text-emerald-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  operational === false ? "bg-rose-500" : "bg-emerald-500 animate-pulse"
                }`}
              ></span>
              <span className="hidden sm:inline">
                {operational === false ? "System Degraded" : "System Operational"}
              </span>
              <span className="sm:hidden">
                {operational === false ? "Degraded" : "OK"}
              </span>
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
