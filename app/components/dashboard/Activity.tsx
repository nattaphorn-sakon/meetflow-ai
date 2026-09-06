"use client";

import { useState } from "react";
import { Zap, ClipboardCheck, Video, Folder, MessageSquare, Bell } from "lucide-react";
import Link from "next/link";
import type { NotificationItem, Task } from "@/app/types";
import {
  activityDescription,
  activityStamp,
  activityTone,
} from "@/app/lib/activity-display";

const iconByType: Record<string, typeof Bell> = {
  recap: Zap,
  summary: Zap,
  task: ClipboardCheck,
  meeting: Video,
  project: Folder,
  workspace: Folder,
  comment: MessageSquare,
  clock: ClipboardCheck,
  bell: Bell,
};

const PREVIEW_COUNT = 2;

type ActivityProps = {
  items: NotificationItem[];
  tasks?: Task[];
};

export default function Activity({ items, tasks = [] }: ActivityProps) {
  const [expanded, setExpanded] = useState(false);
  const canExpand = items.length > PREVIEW_COUNT;
  const visible = expanded || !canExpand ? items : items.slice(0, PREVIEW_COUNT);

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <h2 className="mb-5 text-xl font-semibold text-[#111827]">Activity</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No activity yet</p>
      ) : (
        <>
          <div className="relative space-y-5 pl-1">
            <div className="absolute bottom-2 left-[15px] top-2 w-px bg-[#E5E7EB]" />
            {visible.map((item) => {
              const Icon = iconByType[item.type] ?? Bell;
              const tone = activityTone[item.type] ?? activityTone.bell;
              const task = item.taskId
                ? tasks.find((entry) => entry.id === item.taskId)
                : undefined;
              return (
                <Link
                  key={item.id}
                  href={item.link || "/notifications"}
                  className="relative z-10 flex gap-3"
                >
                  <div
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone.bg} ${tone.icon}`}
                  >
                    <Icon size={15} />
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <h3 className="text-sm font-medium text-[#111827]">{item.title}</h3>
                    <p className="text-sm text-gray-500">
                      {activityDescription(item, task)}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-400">{activityStamp(item.time)}</p>
                  </div>
                </Link>
              );
            })}
          </div>
          {canExpand ? (
            <button
              type="button"
              onClick={() => setExpanded((current) => !current)}
              className="mt-4 text-sm font-semibold text-[#3B5BFF] hover:underline"
            >
              {expanded ? "แสดงน้อยลง" : "ดูเพิ่มเติม"}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
