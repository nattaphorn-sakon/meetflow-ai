"use client";

import { Calendar, Clock3 } from "lucide-react";

export default function MeetingForm() {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-8">

      {/* Title */}

      <div>
        <label className="mb-3 block text-lg font-medium">
          Meeting Title *
        </label>

        <input
          type="text"
          placeholder="e.g. Q4 Strategy Planning"
          className="h-14 w-full rounded-2xl border border-gray-200 px-5 outline-none transition focus:border-blue-600"
        />
      </div>

      {/* Description */}

      <div className="mt-8">
        <label className="mb-3 block text-lg font-medium">
          Description
        </label>

        <textarea
          rows={4}
          placeholder="What will you discuss in this meeting?"
          className="w-full rounded-2xl border border-gray-200 p-5 outline-none transition focus:border-blue-600"
        />
      </div>

      {/* Date Time Duration */}

      <div className="mt-8 grid grid-cols-3 gap-5">

        <div>

          <label className="mb-3 flex items-center gap-2 font-medium">
            <Calendar size={18} />
            Date
          </label>

          <input
            type="date"
            className="h-14 w-full rounded-2xl border border-gray-200 px-5 outline-none"
          />

        </div>

        <div>

          <label className="mb-3 flex items-center gap-2 font-medium">
            <Clock3 size={18} />
            Time
          </label>

          <input
            type="time"
            className="h-14 w-full rounded-2xl border border-gray-200 px-5 outline-none"
          />

        </div>

        <div>

          <label className="mb-3 block font-medium">
            Duration
          </label>

          <select className="h-14 w-full rounded-2xl border border-gray-200 px-5 outline-none">

            <option>15 min</option>
            <option>30 min</option>
            <option>45 min</option>
            <option>60 min</option>

          </select>

        </div>

      </div>

      {/* Project */}

      <div className="mt-8">

        <label className="mb-3 block font-medium">
          Project
        </label>

        <select className="h-14 w-full rounded-2xl border border-gray-200 px-5 outline-none">

          <option>Q4 Product Launch</option>

          <option>Design System v3</option>

          <option>Mobile App v2</option>

        </select>

      </div>

    </div>
  );
}