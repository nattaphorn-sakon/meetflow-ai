"use client";

import Link from "next/link";
import { Video, CheckCircle2 } from "lucide-react";
import { useClockTime } from "@/app/hooks/useClockTime";
import type { DashboardDto } from "@/app/lib/api";
import { formatMeetingDate } from "@/app/lib/time";
import { meetingUiStatusFromRaw } from "@/app/lib/meeting-status";

type RecentMeetingsProps = {
  meetings: DashboardDto["recentMeetings"];
};

export default function RecentMeetings({ meetings }: RecentMeetingsProps) {
  const formatTime = useClockTime();
  const recent = meetings.slice(0, 4);

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-[#111827]">Recent Meetings</h2>
        <Link
          href="/meetings"
          className="text-sm font-semibold text-[#3B5BFF] transition hover:text-[#244BFF]"
        >
          View all
        </Link>
      </div>
      {recent.length === 0 ? (
        <p className="text-sm text-gray-500">No recent meetings</p>
      ) : (
        <div className="divide-y divide-[#E5E7EB]">
          {recent.map((meeting) => {
            const uiStatus = meetingUiStatusFromRaw(meeting.status);
            return (
              <Link
                key={meeting.id}
                href={`/meetings/${meeting.id}`}
                className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF1FF]">
                    <Video size={18} className="text-[#3B5BFF]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-medium text-[#111827]">{meeting.title}</h3>
                    <p className="text-sm text-gray-500">
                      {[formatMeetingDate(meeting.date), meeting.time ? formatTime(meeting.time) : ""]
                        .filter(Boolean)
                        .join(", ")}
                      {meeting.duration ? ` · ${meeting.duration}` : ""}
                      {` · ${meeting.people} participants`}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                  {meeting.ai && (
                    <div className="flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                      AI
                      <CheckCircle2 size={13} />
                    </div>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                      uiStatus === "Past"
                        ? "bg-gray-100 text-gray-600"
                        : uiStatus === "In Progress"
                          ? "bg-green-50 text-green-700"
                          : "bg-blue-50 text-blue-700"
                    }`}
                  >
                    {uiStatus === "Past"
                      ? "ended"
                      : uiStatus === "In Progress"
                        ? "live"
                        : "upcoming"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
