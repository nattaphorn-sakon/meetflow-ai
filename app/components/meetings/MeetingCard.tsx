"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRealtime } from "@/app/context/RealtimeContext";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import { useClockTime } from "@/app/hooks/useClockTime";
import UserAvatar from "@/app/components/ui/UserAvatar";
import {
  formatLiveElapsedTime,
  formatMeetingDate,
  formatMeetingEndedTime,
} from "@/app/lib/time";
import { meetingLifecycle } from "@/app/lib/meeting-status";
import { sameUserId, toUserId } from "@/lib/user-id";
import MeetingLifecycleBadge from "./MeetingLifecycleBadge";
import {
  Calendar,
  Clock3,
  User,
  Users,
  Video,
  Sparkles,
} from "lucide-react";

type MeetingCardProps = {
  id: number;
  title: string;
  date: string;
  time: string;
  endTime?: string;
  duration: string;
  people: number;
  project: string;
  ai: boolean;
  status: string;
  liveStartedAt?: string | null;
  liveEndedAt?: string | null;
  createdBy?: number;
  members: {
    initials: string;
    color: string;
    name?: string;
    email?: string;
    userId?: number;
    profileImage?: string | null;
  }[];
};

export default function MeetingCard({
  id,
  title,
  date,
  time,
  duration,
  people,
  project,
  ai,
  members,
  status,
  liveStartedAt,
  liveEndedAt,
  createdBy,
}: MeetingCardProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();
  const formatTime = useClockTime();
  const { presenceByMeetingId } = useRealtime();
  const lookupKey = String(Number(id));
  const liveCount = presenceByMeetingId[lookupKey] ?? 0;
  const life = meetingLifecycle(status);
  const isLive = liveCount > 0;
  const isEnded = !isLive && life === "ENDED";
  const currentUserId = toUserId(user?.userId) ?? toUserId(user?.id);
  const canJoin = Boolean(
    currentUserId &&
      (sameUserId(currentUserId, createdBy) ||
        members.some((member) => sameUserId(member.userId, currentUserId)))
  );
  const [relativeTimeNow, setRelativeTimeNow] = useState(() => Date.now());
  useEffect(() => {
    if (!(isLive && liveStartedAt) && !(isEnded && liveEndedAt)) return;
    const timer = window.setInterval(() => setRelativeTimeNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [isLive, isEnded, liveStartedAt, liveEndedAt]);
  const actionLabel = "Join";
  const liveElapsed = liveStartedAt
    ? formatLiveElapsedTime(liveStartedAt, relativeTimeNow)
    : "";
  const liveTimeLabel =
    liveElapsed === "now"
      ? "Live started now"
      : liveElapsed
        ? `Live for ${liveElapsed}`
        : "Live now";
  const durationLabel = isLive
    ? liveTimeLabel
    : isEnded && liveEndedAt
      ? `Ended ${formatMeetingEndedTime(liveEndedAt, relativeTimeNow)}`
      : duration.trim() || null;

  return (
    <Link href={`/meetings/${id}`} className="block min-w-0">
      <div className="rounded-3xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 sm:h-14 sm:w-14">
              <Video className="text-blue-600" size={24} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <h3 className="text-lg font-semibold text-gray-900 sm:text-xl">
                  {title}
                </h3>

                {isLive ? <MeetingLifecycleBadge status="In Progress" /> : null}

                {ai && (
                  <span className="flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-600">
                    <Sparkles size={12} />
                    AI
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500 sm:gap-5">
                <div className="flex items-center gap-2">
                  <Calendar size={15} />
                  <span>
                    {[formatMeetingDate(date), formatTime(time)]
                      .filter(Boolean)
                      .join(", ") || "Date TBD"}
                  </span>
                </div>

                {durationLabel ? (
                  <div className="flex items-center gap-2">
                    <Clock3 size={15} />
                    <span>{durationLabel}</span>
                  </div>
                ) : null}

                <div className="flex items-center gap-2">
                  <Users size={15} />
                  <span>{people} people</span>
                </div>

                <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-500">
                  {project}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end sm:gap-6">
            <div className="flex -space-x-2">
              {members.map((member, index) => (
                <UserAvatar
                  key={`${member.userId ?? member.email ?? member.initials}-${index}`}
                  src={member.profileImage}
                  userId={member.userId}
                  email={member.email}
                  name={member.name}
                  initials={member.initials}
                  className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-white text-sm font-semibold text-white"
                />
              ))}
            </div>

            <div className="flex flex-col items-end">
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  if (!canJoin) {
                    showToast(
                      "You are not a participant of this meeting",
                      "error"
                    );
                    return;
                  }
                  router.push(`/meetings/${id}/room`);
                }}
                className={
                  isLive
                    ? "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border-2 border-blue-500 bg-white px-3 py-1.5 font-medium text-blue-600 hover:bg-blue-50"
                    : "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-blue-600 px-6 py-2 font-medium text-white hover:bg-blue-700"
                }
              >
                {isLive && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-sm font-semibold text-green-700">
                    <User size={14} strokeWidth={2.4} />
                    {liveCount}
                  </span>
                )}
                <span className={isLive ? "pr-2" : undefined}>{actionLabel}</span>
              </button>
              {isLive && (
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  LIVE
                  <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
                  {liveCount > 0 ? `${liveCount} in the room` : "In Progress"}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
