"use client";

import Link from "next/link";
import { Calendar, Flag } from "lucide-react";
import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileLink from "@/app/components/ui/ProfileLink";

type TaskCardProps = {
  id?: string | number;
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
  id = "1",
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
  const flagColor =
    priority === "High"
      ? "text-red-500"
      : priority === "Medium"
      ? "text-amber-500"
      : "text-emerald-500";

  return (
    <Link href={`/tasks/${id}`} className="block">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md cursor-pointer">
        <div>
          <span
            className={`inline-block rounded-md px-2.5 py-1 text-sm font-medium ${tagColor}`}
          >
            {tag}
          </span>
        </div>

        <h3 className="text-lg font-medium leading-snug text-slate-600">
          {title}
        </h3>

        <div className="flex items-center justify-between gap-3 pt-0.5 text-sm text-slate-500">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center gap-1.5 font-medium capitalize">
              <Flag size={16} className={flagColor} />
              <span className={flagColor}>{priority}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar size={16} />
              <span>{date}</span>
            </div>
          </div>

          <ProfileLink
            userId={assigneeUserId}
            className="flex min-w-0 items-center gap-2"
          >
            <UserAvatar
              profileLink={false}
              userId={assigneeUserId}
              src={assigneeProfileImage}
              name={assigneeName}
              email={assigneeName}
              initials={assigneeInitials}
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
            />
            {assigneeName ? (
              <span className="hidden max-w-[140px] truncate text-base font-medium text-slate-500 hover:underline sm:inline">
                {assigneeName}
              </span>
            ) : null}
          </ProfileLink>
        </div>
      </div>
    </Link>
  );
}
