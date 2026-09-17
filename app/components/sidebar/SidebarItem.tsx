"use client";

import Link from "next/link";
import { LucideIcon } from "lucide-react";

type Props = {
  href: string;
  title: string;
  icon: LucideIcon;
  active?: boolean;
  badge?: number;
  onNavigate?: () => void;
};

export default function SidebarItem({
  href,
  title,
  icon: Icon,
  active,
  badge = 0,
  onNavigate,
}: Props) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition duration-200
      ${
        active
          ? "bg-[#EAF1FF] font-semibold text-[#3B5BFF]"
          : "text-[var(--mf-muted)] hover:bg-[var(--mf-subtle)]"
      }`}
    >
      <Icon
        size={18}
        className={active ? "text-[#3B5BFF]" : "text-gray-500"}
      />
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {badge > 0 ? (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#5865F2] px-1.5 text-[10px] font-bold text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </Link>
  );
}
