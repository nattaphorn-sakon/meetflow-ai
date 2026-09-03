"use client";

import { Calendar, Clock3, Users, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Meeting } from "@/app/types";
import { useClockTime } from "@/app/hooks/useClockTime";
import { formatMeetingDate } from "@/app/lib/time";
import { meetingLifecycle } from "@/app/lib/meeting-status";
import MeetingLifecycleBadge from "@/app/components/meetings/MeetingLifecycleBadge";

type MeetingHeroProps = {
  meeting: Meeting;
  onDelete?: () => void;
};

export default function MeetingHero({
  meeting,
  onDelete,
}: MeetingHeroProps) {
  const router = useRouter();
  const formatTime = useClockTime();
  const [starting, setStarting] = useState(false);
  const life = meetingLifecycle(meeting.status);
  const actionLabel = life === "ENDED" ? "Resume Meeting" : "Join";

  const goToRoom = () => {
    setStarting(true);
    router.push(`/meetings/${meeting.id}/room`);
  };

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-8">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100">
              <span className="text-2xl font-bold text-blue-600">
                M
              </span>
            </div>
            <div>
              <h1 className="text-4xl font-bold">
                {meeting.title}
              </h1>
              <div className="mt-2 flex items-center gap-3">
                <p className="text-gray-500">
                  {meeting.project}
                </p>
                <MeetingLifecycleBadge status={meeting.status} />
              </div>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-6">
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar size={18} />
              {formatMeetingDate(meeting.date) || "Date TBD"}
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <Clock3 size={18} />
              {formatTime(meeting.time)}
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <Users size={18} />
              {meeting.people} Participants
            </div>
          </div>
        </div>
        <div className="flex items-start gap-3">
        <button
          type="button"
          disabled={starting}
          onClick={() => goToRoom()}
          className="flex items-center gap-2 rounded-2xl bg-blue-600 px-8 py-4 font-semibold text-white transition hover:bg-blue-700"
        >
          <Play size={18} />
          {actionLabel}
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="rounded-2xl border border-red-200 px-6 py-4 font-semibold text-red-600"
          >
            Delete
          </button>
        )}
        </div>
      </div>
    </div>
  );
}
