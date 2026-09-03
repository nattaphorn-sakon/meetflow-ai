"use client";

import { meetingLifecycle } from "@/app/lib/meeting-status";

type MeetingLifecycleBadgeProps = {
  status: string;
  variant?: "light" | "dark";
};

export default function MeetingLifecycleBadge({
  status,
  variant = "light",
}: MeetingLifecycleBadgeProps) {
  const life = meetingLifecycle(status);
  if (life === "CANCELLED") return null;

  if (life === "IN_PROGRESS") {
    return (
      <span
        className={
          variant === "dark"
            ? "inline-flex items-center gap-1.5 rounded-full bg-green-500/15 px-3 py-1 text-xs font-semibold text-green-400"
            : "inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700"
        }
      >
        <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
        LIVE
      </span>
    );
  }

  if (life === "ENDED") {
    return (
      <span
        className={
          variant === "dark"
            ? "inline-flex items-center gap-1.5 rounded-full bg-slate-500/20 px-3 py-1 text-xs font-semibold text-slate-300"
            : "inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600"
        }
      >
        <span className="h-1.5 w-1.5 rounded-full bg-gray-500" />
        Ended
      </span>
    );
  }

  return (
    <span
      className={
        variant === "dark"
          ? "inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300"
          : "inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600"
      }
    >
      <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
      Scheduled
    </span>
  );
}
