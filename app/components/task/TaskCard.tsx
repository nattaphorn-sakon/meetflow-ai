"use client";

import Link from "next/link";
import { Calendar, Flag } from "lucide-react";
import UserAvatar from "@/app/components/ui/UserAvatar";

type TaskCardProps = {
  id?: string | number; // เพิ่ม id เพื่อใช้ทำ URL
  tag: string;
  tagColor: string;
  title: string;
  priority: "High" | "Medium" | "Low";
  date: string;
  assigneeInitials: string;
  assigneeColor: string;
  assigneeUserId?: number | null;
  assigneeName?: string;
  assigneeProfileImage?: string | null;
};

export default function TaskCard({
  id = "1", // ค่า default เป็น 1
  tag,
  tagColor,
  title,
  priority,
  date,
  assigneeInitials,
  assigneeColor: _assigneeColor,
  assigneeUserId,
  assigneeName,
  assigneeProfileImage,
}: TaskCardProps) {
  // สีของ Flag ตามระดับ Priority
  const flagColor =
    priority === "High"
      ? "text-red-500"
      : priority === "Medium"
      ? "text-amber-500"
      : "text-emerald-500";

  return (
    <Link href={`/tasks/${id}`} className="block">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md cursor-pointer">
        {/* Tag */}
        <div>
          <span
            className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-medium ${tagColor}`}
          >
            {tag}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>

        {/* Footer Details */}
        <div className="flex items-center justify-between pt-1 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            {/* Priority Flag */}
            <div className="flex items-center gap-1 font-medium capitalize">
              <Flag size={14} className={flagColor} />
              <span className={flagColor}>{priority}</span>
            </div>

            {/* Date */}
            <div className="flex items-center gap-1">
              <Calendar size={13} />
              <span>{date}</span>
            </div>
          </div>

          {/* Assignee Avatar */}
          <UserAvatar
            userId={assigneeUserId}
            src={assigneeProfileImage}
            name={assigneeName}
            email={assigneeName}
            initials={assigneeInitials}
            className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full text-[10px] font-bold text-white"
          />
        </div>
      </div>
    </Link>
  );
}
