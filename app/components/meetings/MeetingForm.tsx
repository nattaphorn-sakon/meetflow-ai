"use client";

import { Calendar, Clock3 } from "lucide-react";
import type { Meeting } from "@/app/types";

export type MeetingFormValue = {
  title: string;
  description: string;
  date: string;
  time: string;
  duration: string;
  projectId: number;
};

type MeetingFormProps = {
  value: MeetingFormValue;
  onChange: (value: MeetingFormValue) => void;
  projects: { id: number; title: string }[];
};

export default function MeetingForm({
  value,
  onChange,
  projects,
}: MeetingFormProps) {
  const update = (patch: Partial<MeetingFormValue>) =>
    onChange({ ...value, ...patch });

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-8">
      <div>
        <label className="mb-3 block text-base font-medium sm:text-lg">Meeting Title *</label>
        <input
          type="text"
          value={value.title}
          onChange={(event) => update({ title: event.target.value })}
          placeholder="e.g. Q4 Strategy Planning"
          className="h-12 w-full rounded-2xl border border-gray-200 px-5 outline-none transition focus:border-blue-600 sm:h-14"
        />
      </div>

      <div className="mt-6 sm:mt-8">
        <label className="mb-3 block text-base font-medium sm:text-lg">Description</label>
        <textarea
          rows={4}
          value={value.description}
          onChange={(event) => update({ description: event.target.value })}
          placeholder="What will you discuss in this meeting?"
          className="w-full rounded-2xl border border-gray-200 p-5 outline-none transition focus:border-blue-600"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:mt-8 sm:grid-cols-3">
        <div>
          <label className="mb-3 flex items-center gap-2 font-medium">
            <Calendar size={18} />
            Date
          </label>
          <input
            type="date"
            value={value.date}
            onChange={(event) => update({ date: event.target.value })}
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
            value={value.time}
            onChange={(event) => update({ time: event.target.value })}
            className="h-14 w-full rounded-2xl border border-gray-200 px-5 outline-none"
          />
        </div>
        <div>
          <label className="mb-3 block font-medium">Duration</label>
          <select
            value={value.duration}
            onChange={(event) => update({ duration: event.target.value })}
            className="h-14 w-full rounded-2xl border border-gray-200 px-5 outline-none"
          >
            <option>15 min</option>
            <option>30 min</option>
            <option>45 min</option>
            <option>60 min</option>
          </select>
        </div>
      </div>

      <div className="mt-8">
        <label className="mb-3 block font-medium">Project</label>
        <select
          value={value.projectId}
          onChange={(event) => update({ projectId: Number(event.target.value) })}
          className="h-14 w-full rounded-2xl border border-gray-200 px-5 outline-none"
        >
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.title}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export type { Meeting };
