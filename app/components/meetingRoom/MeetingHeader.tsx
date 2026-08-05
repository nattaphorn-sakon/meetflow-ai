"use client";

import {
  Users,
  Circle,
  Clock3,
} from "lucide-react";

import { meetings } from "@/app/data/meetings";

type MeetingHeaderProps = {
  meeting: (typeof meetings)[number];
};

export default function MeetingHeader({
  meeting,
}: MeetingHeaderProps) {
  return (
    <div className="flex items-center justify-between px-8 py-5 border-b border-slate-800/80 bg-[#0b101b] text-white">

      {/* Left */}
      <div>
        <h1 className="text-2xl font-semibold text-white">
          {meeting.project}
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          {meeting.title}
        </p>
      </div>

      {/* Right */}
      <div className="flex items-center gap-8">

        {/* Recording */}
        <div className="flex items-center gap-2 rounded-full bg-red-500/10 border border-red-500/20 px-4 py-1.5">
          <Circle
            size={8}
            className="fill-red-500 text-red-500 animate-pulse"
          />

          <span className="text-sm font-medium text-red-400">
            Recording
          </span>
        </div>

        {/* Time */}
        <div className="flex items-center gap-2 text-slate-300">
          <Clock3 size={18} className="text-slate-400" />

          <span className="text-sm font-medium">
            {meeting.duration}
          </span>
        </div>

        {/* Participants */}
        <div className="flex items-center gap-2 text-slate-300">
          <Users size={18} className="text-slate-400" />

          <span className="text-sm font-medium">
            {meeting.people} Participants
          </span>
        </div>

      </div>

    </div>
  );
}
