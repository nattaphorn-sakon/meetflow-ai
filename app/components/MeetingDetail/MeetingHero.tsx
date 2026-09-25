"use client";

import { Calendar, Clock3, Users, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Meeting } from "@/app/types";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import { useClockTime } from "@/app/hooks/useClockTime";
import { formatMeetingDate } from "@/app/lib/time";
import { meetingLifecycle } from "@/app/lib/meeting-status";
import { sameUserId, toUserId } from "@/lib/user-id";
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
  const { user } = useAuth();
  const { showToast } = useToast();
  const formatTime = useClockTime();
  const [starting, setStarting] = useState(false);
  const life = meetingLifecycle(meeting.status);
  const actionLabel = life === "ENDED" ? "Resume Meeting" : "Join";
  const currentUserId = toUserId(user?.userId) ?? toUserId(user?.id);
  const canJoin = Boolean(
    currentUserId &&
      (sameUserId(currentUserId, meeting.createdBy) ||
        meeting.members.some((member) =>
          sameUserId(member.userId, currentUserId)
        ))
  );

  const goToRoom = () => {
    if (!canJoin) {
      showToast("You are not a participant of this meeting", "error");
      return;
    }
    setStarting(true);
    router.push(`/meetings/${meeting.id}/room`);
  };

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-start gap-3 sm:items-center sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 sm:h-16 sm:w-16">
              <span className="text-xl font-bold text-blue-600 sm:text-2xl">
                M
              </span>
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-bold sm:text-3xl lg:text-4xl">
                {meeting.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="text-gray-500">{meeting.project}</p>
                <MeetingLifecycleBadge status={meeting.status} />
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-4 sm:mt-8 sm:gap-6">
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
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-start">
          <button
            type="button"
            disabled={starting}
            onClick={() => goToRoom()}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-8 py-3 font-semibold text-white transition hover:bg-blue-700 sm:w-auto sm:py-4"
          >
            <Play size={18} />
            {actionLabel}
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="min-h-11 w-full rounded-2xl border border-red-200 px-6 py-3 font-semibold text-red-600 sm:w-auto sm:py-4"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
