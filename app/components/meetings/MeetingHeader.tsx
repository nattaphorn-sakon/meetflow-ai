"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { useMeetings } from "@/app/context/MeetingContext";
import { meetingScheduleTab } from "@/app/lib/meeting-status";

export default function MeetingHeader() {
  const { meetings } = useMeetings();
  const upcoming = meetings.filter(
    (meeting) => meetingScheduleTab(meeting) === "Upcoming"
  ).length;
  const live = meetings.filter(
    (meeting) => meetingScheduleTab(meeting) === "Live"
  ).length;
  const past = meetings.filter(
    (meeting) => meetingScheduleTab(meeting) === "Past"
  ).length;

  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-4xl font-bold text-gray-900">Meetings</h1>
        <p className="mt-2 text-lg text-gray-500">
          {meetings.length} meetings · {upcoming} upcoming · {live} live · {past} past
        </p>
      </div>
      <Link
        href="/meetings/new"
        className="flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 font-medium text-white transition hover:bg-blue-700"
      >
        <Plus size={18} />
        Schedule Meeting
      </Link>
    </div>
  );
}
