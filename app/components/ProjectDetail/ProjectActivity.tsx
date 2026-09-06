"use client";

import { Zap, ClipboardCheck, Video, Folder, MessageSquare, Bell } from "lucide-react";
import Link from "next/link";
import type { Meeting, NotificationItem, Task } from "@/app/types";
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

type ProjectActivityProps = {
  projectId: number;
  notifications: NotificationItem[];
  tasks: Task[];
  meetings: Meeting[];
};

export default function ProjectActivity({
  projectId,
  notifications,
  tasks,
  meetings,
}: ProjectActivityProps) {
  const meetingIds = new Set(
    meetings.filter((meeting) => meeting.projectId === projectId).map((meeting) => meeting.id)
  );
  const items = notifications.filter((item) => {
    if (item.projectId === projectId) return true;
    if (item.taskId && tasks.some((task) => task.id === item.taskId && task.projectId === projectId)) {
      return true;
    }
    if (item.meetingId && meetingIds.has(item.meetingId)) return true;
    return false;
  });

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-6 text-2xl font-semibold text-gray-900">Activity</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">
          No project activity yet. Updates appear when tasks or meetings in this
          project change.
        </p>
      ) : (
        <div className="relative space-y-5 pl-1">
          <div className="absolute bottom-2 left-[15px] top-2 w-px bg-gray-200" />
          {items.map((item) => {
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
                  className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone.bg} ${tone.icon}`}
                >
                  <Icon size={16} />
                </div>
                <div className="min-w-0 pt-0.5">
                  <h3 className="text-sm font-semibold text-gray-900">{item.title}</h3>
                  <p className="text-sm text-gray-500">
                    {activityDescription(item, task)}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-400">{activityStamp(item.time)}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
