"use client";

import { Zap, ClipboardCheck, Video, Folder, MessageSquare, Bell } from "lucide-react";
import Link from "next/link";
import type { DashboardDto } from "@/app/lib/api";

const iconByType: Record<string, typeof Bell> = {
  recap: Zap,
  summary: Zap,
  task: ClipboardCheck,
  meeting: Video,
  project: Folder,
  workspace: Folder,
  comment: MessageSquare,
  bell: Bell,
};

type ActivityProps = {
  items: DashboardDto["activities"];
};

export default function Activity({ items }: ActivityProps) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <h2 className="mb-5 text-xl font-semibold text-[#111827]">Activity</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No activity yet</p>
      ) : (
        <div className="relative space-y-5 pl-1">
          <div className="absolute bottom-2 left-[15px] top-2 w-px bg-[#E5E7EB]" />
          {items.map((item) => {
            const Icon = iconByType[item.type] ?? Bell;
            return (
              <Link
                key={item.id}
                href={item.link || "/notifications"}
                className="relative z-10 flex gap-3"
              >
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                  <Icon size={15} />
                </div>
                <div className="min-w-0 pt-0.5">
                  <h3 className="text-sm font-medium text-[#111827]">{item.title}</h3>
                  <p className="text-sm text-gray-500">{item.desc}</p>
                  <p className="mt-0.5 text-xs text-gray-400">{item.time}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
