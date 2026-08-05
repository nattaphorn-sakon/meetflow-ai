"use client";

import Link from "next/link";
import {
  Search,
  Bell,
  Plus,
  Command,
} from "lucide-react";

export default function Topbar() {
  return (
    <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#E5E7EB] bg-white px-6">

      <h1 className="text-xl font-semibold text-[#111827]">
        Dashboard
      </h1>

      <div className="flex items-center gap-4">

        <div className="relative">

          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            placeholder="Quick search..."
            className="h-10 w-[320px] rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] pl-10 pr-12 text-sm outline-none transition focus:border-[#3B5BFF] focus:ring-1 focus:ring-[#3B5BFF]/20"
          />

          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center rounded-md bg-gray-100 px-1.5 py-0.5 text-xs text-gray-500">
            <Command size={11} />
          </div>

        </div>

        <Link
  href="/meetings/new"
  className="flex h-10 items-center gap-2 rounded-xl bg-[#3B5BFF] px-4 text-sm font-semibold text-white shadow-sm shadow-blue-100/20 transition hover:bg-[#244BFF]"
>
  <Plus size={16} />
  New Meeting
</Link>

        <button className="relative flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 transition hover:bg-gray-100">

          <Bell size={20} />

          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500"></span>

        </button>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3B5BFF] text-sm font-semibold text-white">

          SJ

        </div>

      </div>

    </header>
  );
}
