"use client";

import Link from "next/link";
import { LucideIcon } from "lucide-react";

type Props = {
  href: string;
  title: string;
  icon: LucideIcon;
  active?: boolean;
};

export default function SidebarItem({
  href,
  title,
  icon: Icon,
  active,
}: Props) {
  return (
    <Link
      href={href}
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
      {title}
    </Link>
  );
}
