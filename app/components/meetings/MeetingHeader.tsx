"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { useMeetings } from "@/app/context/MeetingContext";
import { useRealtime } from "@/app/context/RealtimeContext";
import { meetingListTabWithPresence } from "@/app/lib/meeting-status";

export default function MeetingHeader() {
  const { meetings } = useMeetings();
  const { activeParticipantCount } = useRealtime();
  const tabFor = (meeting: (typeof meetings)[number]) =>
    meetingListTabWithPresence(meeting, activeParticipantCount(meeting.id));
  const upcoming = meetings.filter(
    (meeting) => tabFor(meeting) === "Upcoming"
  ).length;
  const live = meetings.filter(
    (meeting) => tabFor(meeting) === "Live"
  ).length;
  const past = meetings.filter(
    (meeting) => tabFor(meeting) === "Past"
  ).length;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl lg:text-4xl">
          Meetings
        </h1>
        <p className="mt-2 text-base text-gray-500 sm:text-lg">
          {meetings.length} meetings · {upcoming} upcoming · {live} live · {past}{" "}
          past
        </p>
      </div>
      <Link
        href="/meetings/new"
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 sm:w-auto sm:py-4"
      >
        <Plus size={18} />
        Schedule Meeting
      </Link>
    </div>
  );
}
