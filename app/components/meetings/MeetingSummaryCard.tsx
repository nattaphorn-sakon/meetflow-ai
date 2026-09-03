"use client";

import { Calendar, Clock3, Users, Sparkles } from "lucide-react";
import { useClockTime } from "@/app/hooks/useClockTime";

type MeetingSummaryCardProps = {
  date?: string;
  time?: string;
  duration?: string;
  people?: number;
  ai?: boolean;
};

export default function MeetingSummaryCard({
  date = "2026-07-14",
  time = "10:00",
  duration = "60 min",
  people = 3,
  ai = true,
}: MeetingSummaryCardProps) {
  const formatTime = useClockTime();
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-6 text-2xl font-semibold">Meeting Summary</h2>
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <Calendar size={18} className="text-gray-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Date</p>
            <h3 className="text-lg font-semibold">{date || "Not set"}</h3>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <Clock3 size={18} className="text-gray-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Time</p>
            <h3 className="text-lg font-semibold">
              {time ? formatTime(time) : "Not set"} • {duration}
            </h3>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <Users size={18} className="text-gray-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Participants</p>
            <h3 className="text-lg font-semibold">{people} people</h3>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <Sparkles size={18} className="text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-gray-500">AI</p>
            <h3 className="text-lg font-semibold text-blue-600">
              {ai ? "Enabled" : "Disabled"}
            </h3>
          </div>
        </div>
      </div>
    </div>
  );
}
