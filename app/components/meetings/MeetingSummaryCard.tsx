"use client";

import {
  Calendar,
  Clock3,
  Users,
  Sparkles,
} from "lucide-react";

export default function MeetingSummaryCard() {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <h2 className="mb-6 text-2xl font-semibold">
        Meeting Summary
      </h2>

      <div className="space-y-6">

        {/* Date */}

        <div className="flex items-start gap-4">

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <Calendar
              size={18}
              className="text-gray-500"
            />
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Date
            </p>

            <h3 className="text-lg font-semibold">
              2026-07-14
            </h3>
          </div>

        </div>

        {/* Time */}

        <div className="flex items-start gap-4">

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <Clock3
              size={18}
              className="text-gray-500"
            />
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Time
            </p>

            <h3 className="text-lg font-semibold">
              10:00 • 60 min
            </h3>
          </div>

        </div>

        {/* Participants */}

        <div className="flex items-start gap-4">

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <Users
              size={18}
              className="text-gray-500"
            />
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Participants
            </p>

            <h3 className="text-lg font-semibold">
              3 people
            </h3>
          </div>

        </div>

        {/* AI */}

        <div className="flex items-start gap-4">

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100">
            <Sparkles
              size={18}
              className="text-blue-600"
            />
          </div>

          <div>
            <p className="text-sm text-gray-500">
              AI
            </p>

            <h3 className="text-lg font-semibold text-blue-600">
              Enabled
            </h3>
          </div>

        </div>

      </div>

    </div>
  );
}