"use client";

import Link from "next/link";
import { Video } from "lucide-react";
import type { Meeting, Project } from "@/app/types";
import { formatMeetingDate } from "@/app/lib/time";

type UpcomingMeetingsProps = {
  project: Pick<Project, "meetings">;
  meetings?: Meeting[];
  onViewAll?: () => void;
};

export default function UpcomingMeetings({
  project,
  meetings,
  onViewAll,
}: UpcomingMeetingsProps) {
  const items =
    meetings && meetings.length > 0
      ? meetings.map((meeting) => ({
          id: meeting.id,
          title: meeting.title,
          time: `${formatMeetingDate(meeting.date) || "Date TBD"} • ${meeting.duration}`,
        }))
      : project.meetings.map((meeting, index) => ({
          id: index,
          title: meeting.title,
          time: meeting.time,
        }));

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Upcoming Meetings</h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-blue-600 hover:text-blue-700"
        >
          View All
        </button>
      </div>

      <div className="space-y-4">
        {items.length === 0 && (
          <p className="text-sm text-gray-500">No upcoming meetings.</p>
        )}
        {items.map((meeting) => (
          <Link
            key={`${meeting.id}-${meeting.title}`}
            href={typeof meeting.id === "number" && meeting.id > 10 ? `/meetings/${meeting.id}` : "/meetings"}
            className="block rounded-2xl border border-gray-100 p-4 transition hover:bg-gray-50"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                <Video size={18} className="text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">{meeting.title}</h3>
                <p className="mt-1 text-sm text-gray-500">{meeting.time}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
