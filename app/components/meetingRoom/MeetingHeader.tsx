"use client";

import { Users, Circle, Clock3, Phone } from "lucide-react";
import type { Meeting } from "@/app/types";
import { useMeetingRoom } from "@/app/context/MeetingRoomContext";
import { useAuth } from "@/app/context/AuthContext";
import { api } from "@/app/lib/api";
import { useState } from "react";
import type { RemoteCallPeer } from "@/app/hooks/useWebRtcMeeting";
import MeetingLifecycleBadge from "@/app/components/meetings/MeetingLifecycleBadge";

type ActiveParticipant = {
  userId: number;
  name: string;
};

type MeetingHeaderProps = {
  meeting: Meeting;
  remotes?: RemoteCallPeer[];
  activeParticipants?: ActiveParticipant[];
};

export default function MeetingHeader({
  meeting,
  activeParticipants = [],
}: MeetingHeaderProps) {
  const { elapsed, recording } = useMeetingRoom();
  const { user } = useAuth();
  const people = activeParticipants.length;
  const isHost = Boolean(user && meeting.createdBy && user.userId === meeting.createdBy);
  const [calling, setCalling] = useState(false);

  return (
    <div className="flex shrink-0 flex-col border-b border-slate-800/80 bg-[#0b101b] text-white">
      <div className="flex items-center justify-between px-8 py-5">
        <div>
          <h1 className="text-2xl font-semibold text-white">{meeting.project}</h1>
          <div className="mt-1 flex items-center gap-3">
            <p className="text-sm text-slate-400">{meeting.title}</p>
            <MeetingLifecycleBadge status={meeting.status} variant="dark" />
          </div>
        </div>
        <div className="flex items-center gap-8">
          {isHost ? (
            <button
              type="button"
              disabled={calling}
              onClick={async () => {
                setCalling(true);
                await api.startMeetingCall(meeting.id);
                setCalling(false);
              }}
              className="flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-sm font-medium text-blue-300"
            >
              <Phone size={14} />
              {calling ? "Calling..." : "Call Participants"}
            </button>
          ) : null}
          {recording ? (
            <div className="flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-4 py-1.5">
              <Circle
                size={8}
                className="animate-pulse fill-red-500 text-red-500"
              />
              <span className="text-sm font-medium text-red-400">Recording</span>
            </div>
          ) : null}
          <div className="flex items-center gap-2 text-slate-300">
            <Clock3 size={18} className="text-slate-400" />
            <span className="text-sm font-medium">{elapsed}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-300">
            <Users size={18} className="text-slate-400" />
            <span className="text-sm font-medium">{people} Participants</span>
          </div>
        </div>
      </div>
      {activeParticipants.length > 0 ? (
        <div className="flex flex-wrap gap-2 px-8 pb-4">
          {activeParticipants.map((item) => (
            <span
              key={`active-${item.userId}`}
              className="rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-xs text-slate-300"
            >
              {item.name}: Joined
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
