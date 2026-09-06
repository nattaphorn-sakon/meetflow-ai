"use client";

import Link from "next/link";
import { useClockTime } from "@/app/hooks/useClockTime";
import type { DashboardDto } from "@/app/lib/api";
import { todayKeyInTimeZone } from "@/app/lib/time";

type CalendarCardProps = {
  todayMeetings: DashboardDto["todayMeetings"];
  meetingDays?: Set<number>;
  timeZone?: string;
};

export default function CalendarCard({
  todayMeetings,
  meetingDays = new Set(),
  timeZone = "Asia/Bangkok",
}: CalendarCardProps) {
  const formatTime = useClockTime();
  const todayKey = todayKeyInTimeZone(timeZone);
  const [year, monthNumber, today] = todayKey.split("-").map(Number);
  const month = monthNumber - 1;
  const monthLabel = new Date(year, month, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <h2 className="text-xl font-semibold text-[#111827]">{monthLabel}</h2>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-sm">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, i) => (
          <div key={`${day}-${i}`} className="py-1 text-xs font-semibold text-gray-400">
            {day}
          </div>
        ))}
        {cells.map((day, i) =>
          day ? (
            <Link
              key={`${day}-${i}`}
              href="/meetings"
              className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm ${
                day === today
                  ? "bg-[#3B5BFF] font-semibold text-white"
                  : meetingDays.has(day)
                    ? "bg-[#EEF4FF] font-semibold text-[#3B5BFF] hover:bg-[#DCE8FF]"
                    : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {day}
            </Link>
          ) : (
            <div key={`empty-${i}`} className="h-8 w-8" />
          )
        )}
      </div>
      <div className="mt-5 border-t border-[#E5E7EB] pt-4">
        <h3 className="text-l font-medium text-[#111827]">Today&apos;s meetings</h3>
        <div className="mt-3 space-y-3">
          {todayMeetings.length === 0 ? (
            <p className="text-sm text-gray-500">No meetings today</p>
          ) : (
            todayMeetings.map((meeting) => (
              <Link
                key={meeting.id}
                href={`/meetings/${meeting.id}`}
                className="block border-l-2 border-[#3B5BFF] pl-3"
              >
                <p className="text-sm font-medium text-[#111827]">{meeting.title}</p>
                <p className="text-xs text-gray-500">
                  {meeting.time ? formatTime(meeting.time) : ""}
                </p>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
