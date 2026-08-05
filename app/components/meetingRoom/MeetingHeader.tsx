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
    <div className="flex items-center justify-between rounded-3xl border border-gray-200 bg-white px-8 py-5 shadow-sm">

      {/* Left */}
      <div>

        <h1 className="text-2xl font-semibold text-gray-900">
          {meeting.project}
        </h1>

        <p className="mt-1 text-gray-500">
          {meeting.title}
        </p>

      </div>

      {/* Right */}

      <div className="flex items-center gap-8">

        {/* Recording */}

        <div className="flex items-center gap-2 rounded-full bg-red-50 px-4 py-2">

          <Circle
            size={10}
            className="fill-red-500 text-red-500"
          />

          <span className="font-medium text-red-600">
            Recording
          </span>

        </div>

        {/* Time */}

        <div className="flex items-center gap-2 text-gray-600">

          <Clock3 size={18} />

          <span className="font-medium">
            {meeting.duration}
          </span>

        </div>

        {/* Participants */}

        <div className="flex items-center gap-2 text-gray-600">

          <Users size={18} />

          <span className="font-medium">
            {meeting.people} Participants
          </span>

        </div>

      </div>

    </div>
  );
}