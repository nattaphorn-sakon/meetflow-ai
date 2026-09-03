'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Users, Settings } from 'lucide-react';

import BackButton from '@/app/components/BackButton';
import { useAuth } from '@/app/context/AuthContext';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready } = useAuth();
  const allowed = ready && user?.role === "admin";

  useEffect(() => {
    if (!ready) return;
    if (user?.role !== "admin") {
      router.replace('/dashboard');
    }
  }, [ready, user, router]);

  if (!allowed) {
    return null;
  }

  // ดึง Page Title ตาม Path ของ Admin ให้สไตล์เดียวกับ Topbar ฝั่ง User
  const getAdminPageTitle = () => {
    if (pathname.startsWith('/admin/users')) return 'User Management';
    if (pathname.startsWith('/admin/settings')) return 'Admin Settings';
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
      name: 'Settings',
      href: '/admin/settings',
      icon: Settings,
    },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F9FAFB]">
      {/* Sidebar ฝั่ง Admin */}
      <aside className="w-64 h-full bg-white border-r border-[#E5E7EB] flex flex-col justify-between shrink-0">
        <div>
          {/* Logo Section (ปรับตำแหน่งขยับป้าย AI ชิดขวา และข้อความเข้าใกล้โลโก้) */}
          <div className="flex h-[72px] shrink-0 items-center border-b border-[#E5E7EB] px-6">
            <div className="flex w-full items-center justify-between">
              
              {/* กลุ่มซ้าย: โลโก้ + ตัวหนังสือ MeetFlow (ปรับ gap-1.5 ให้ชิดกันขึ้น) */}
              <div className="flex items-center gap-1.5">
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

              {/* กลุ่มขวา: ป้าย AI (ดันไปชิดขอบขวาของ Sidebar) */}
              <span className="rounded-md bg-[#EFF6FF] px-2.5 py-1 text-[14px] font-normal text-[#3B5BFF] shrink-0">
                AI
              </span>

            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1 p-4">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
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

        {/* Profile Admin ด้านล่าง Sidebar */}
        <div className="border-t border-[#E5E7EB] p-4">
          <div className="flex items-center gap-3 rounded-xl p-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111827] text-sm font-semibold text-white">
              {(user?.firstName?.[0] ?? user?.email?.[0] ?? "A").toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-sm font-semibold text-[#111827]">
                {`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() ||
                  user?.fullName ||
                  "Admin"}
              </p>
              <p className="truncate text-xs text-gray-500">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex flex-1 flex-col h-full min-w-0 overflow-hidden">
        {/* Topbar ฝั่ง Admin */}
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-6">
          <div className="flex min-w-0 items-center gap-2">
            <BackButton />
            <h1 className="truncate text-xl font-semibold text-[#111827]">
              {getAdminPageTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              System Operational
            </span>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
