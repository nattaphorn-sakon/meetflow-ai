"use client";

import Link from "next/link";
import {
  Calendar,
  Clock3,
  Users,
  Video,
  Sparkles,
} from "lucide-react";

type MeetingCardProps = {
  id: number;
  title: string;
  date: string;
  time: string;
  duration: string;
  people: number;
  project: string;
  ai: boolean;
  status: string;
  members: {
    initials: string;
    color: string;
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
  status,
  members,
}: MeetingCardProps) {
 return (
  <Link href={`/meetings/${id}`} className="block">
    <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between">

        {/* Left */}
        <div className="flex items-center gap-5">

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
            <Video className="text-blue-600" size={24} />
          </div>

          <div>

            <div className="flex items-center gap-3">

              <h3 className="text-xl font-semibold text-gray-900">
                {title}
              </h3>

              {ai && (
                <span className="flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-600">
                  <Sparkles size={12} />
                  AI
                </span>
              )}

            </div>

            <div className="mt-3 flex flex-wrap items-center gap-5 text-sm text-gray-500">

              <div className="flex items-center gap-2">
                <Calendar size={15} />
                <span>
                  {date}, {time}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Clock3 size={15} />
                <span>{duration}</span>
              </div>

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

        {/* Right */}
        <div className="flex items-center gap-6">

          <div className="flex -space-x-2">
            {members.map((member) => (
              <div
                key={member.initials}
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-sm font-semibold text-white ${member.color}`}
              >
                {member.initials}
              </div>
            ))}
          </div>

          {status === "Upcoming" && (
            <button className="rounded-full bg-blue-600 px-6 py-2 font-medium text-white hover:bg-blue-700">
              Join
            </button>
          )}

        </div>

      </div>
    </div>
    </Link>
  );
}