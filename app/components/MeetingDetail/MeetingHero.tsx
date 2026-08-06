"use client";

import { Calendar, Clock3, Users, Play } from "lucide-react";
import { meetings } from "@/app/data/meetings";
import { useRouter } from "next/navigation";

type MeetingHeroProps = {
  meeting: (typeof meetings)[number];
};

export default function MeetingHero({
  meeting,
}: MeetingHeroProps) {
  const router = useRouter();

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-8">

      <div className="flex items-start justify-between">

        {/* Left */}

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

              <p className="mt-2 text-gray-500">
                {meeting.project}
              </p>

            </div>

          </div>

          <div className="mt-8 flex flex-wrap gap-6">

            <div className="flex items-center gap-2 text-gray-600">
              <Calendar size={18} />
              {meeting.date}
            </div>

            <div className="flex items-center gap-2 text-gray-600">
              <Clock3 size={18} />
              {meeting.time}
            </div>

            <div className="flex items-center gap-2 text-gray-600">
              <Users size={18} />
              {meeting.people} Participants
            </div>

          </div>

        </div>

        {/* Right */}

        <button
          onClick={() =>
            router.push(`/meetings/${meeting.id}/room`)
          }
          className="flex items-center gap-2 rounded-2xl bg-blue-600 px-8 py-4 font-semibold text-white transition hover:bg-blue-700"
        >
          <Play size={18} />
          Start Meeting
        </button>

      </div>

    </div>
  );
}