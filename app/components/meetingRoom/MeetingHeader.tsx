"use client";

import { ArrowLeft, Users, Circle, Clock3, Link2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Meeting } from "@/app/types";
import { useMeetingRoom } from "@/app/context/MeetingRoomContext";
import { useToast } from "@/app/components/ui/Toast";
import { useState } from "react";
import type { RemoteCallPeer } from "@/app/hooks/useWebRtcMeeting";
import UserAvatar from "@/app/components/ui/UserAvatar";

type ActiveParticipant = {
  userId: number;
  name: string;
  email?: string;
  profileImage?: string | null;
};

type MeetingHeaderProps = {
  meeting: Meeting;
  remotes?: RemoteCallPeer[];
  activeParticipants?: ActiveParticipant[];
  compact?: boolean;
};

export default function MeetingHeader({
  meeting,
  activeParticipants = [],
  compact = false,
}: MeetingHeaderProps) {
  const router = useRouter();
  const { elapsed, recording } = useMeetingRoom();
  const { showToast } = useToast();
  const people = activeParticipants.length;
  const [participantsOpen, setParticipantsOpen] = useState(false);

  const copyMeetingLink = async () => {
    const link = `${window.location.origin}/meetings/${meeting.id}/room`;
    try {
      await navigator.clipboard.writeText(link);
      showToast("Meeting link copied");
    } catch {
      const input = document.createElement("textarea");
      input.value = link;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
      showToast("Meeting link copied");
    }
  };

  return (
    <div className="flex shrink-0 flex-col border-b border-slate-200 bg-white text-slate-900 dark:border-slate-800/80 dark:bg-[#0b101b] dark:text-white">
      <div
        className={`flex items-center justify-between gap-3 ${
          compact ? "px-3 py-2" : "px-4 py-3 min-[900px]:px-8 min-[900px]:py-5"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => router.push(`/meetings/${meeting.id}`)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Back"
            title="Back"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <h1
                data-no-translate="true"
                className={`truncate font-semibold text-slate-900 dark:text-white ${
                  compact ? "text-base" : "text-lg min-[900px]:text-2xl"
                }`}
              >
                {meeting.project}
              </h1>
            </div>
            {!compact ? (
              <div className="mt-1 flex items-center gap-3">
              <p
                data-no-translate="true"
                className="text-sm text-slate-500 dark:text-slate-400"
              >
                {meeting.title}
              </p>
              </div>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 min-[900px]:gap-8">
          <button
            type="button"
            onClick={() => void copyMeetingLink()}
            className="flex items-center gap-2 rounded-lg px-2 py-1 text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
            aria-label="Copy meeting link"
            title="Copy meeting link"
          >
            <Link2 size={17} />
            <span className={compact ? "hidden" : "text-sm font-medium"}>
              Share link
            </span>
          </button>
          {recording ? (
            <div className="flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-4 py-1.5">
              <Circle
                size={8}
                className="animate-pulse fill-red-500 text-red-500"
              />
              <span className="text-sm font-medium text-red-400">Recording</span>
            </div>
          ) : null}
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <Clock3 size={18} className="text-slate-400" />
            <span className="text-sm font-medium">{elapsed}</span>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setParticipantsOpen((open) => !open)}
              className="flex items-center gap-2 rounded-lg px-2 py-1 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-expanded={participantsOpen}
              aria-label="View meeting participants"
            >
              <Users size={18} className="text-slate-400" />
              <span className="text-sm font-medium">
                {people} {people === 1 ? "Participant" : "Participants"}
              </span>
            </button>
            {participantsOpen ? (
              <div className="absolute right-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                <p className="px-2 pb-2 pt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Meeting participants
                </p>
                {activeParticipants.length > 0 ? (
                  <div className="max-h-56 space-y-1 overflow-y-auto">
                    {activeParticipants.map((item) => (
                      <div
                        key={`participant-menu-${item.userId}`}
                        className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <UserAvatar
                          profileLink={false}
                          userId={item.userId}
                          src={item.profileImage}
                          name={item.name}
                          email={item.email}
                          className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-[10px] font-semibold text-white"
                        />
                        <span
                          data-no-translate="true"
                          className="min-w-0 flex-1 truncate text-sm font-medium"
                        >
                          {item.name}
                        </span>
                        <span className="h-2 w-2 rounded-full bg-emerald-500" title="Joined" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="px-2 py-3 text-sm text-slate-500">
                    No participants yet
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
