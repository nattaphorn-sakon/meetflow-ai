"use client";

import { Calendar } from "lucide-react";

import { formatDueLabel, isoDateOnly } from "@/app/lib/ids";

type DueDateFieldProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
};

export default function DueDateField({
  value,
  onChange,
  className = "",
  disabled = false,
}: DueDateFieldProps) {
  const iso = isoDateOnly(value);
  const label = iso ? formatDueLabel(iso) : "Select date";

  return (
    <div className={`relative ${className}`}>
      <div
        className={`pointer-events-none flex h-11 w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm ${
          disabled ? "opacity-60" : ""
        }`}
      >
        <Calendar size={16} className="shrink-0 text-slate-400" />
        <span className={iso ? "font-medium text-slate-800" : "text-slate-400"}>
          {label}
        </span>
      </div>
      <input
        type="date"
        name="due_date"
        value={iso}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onInput={(event) => onChange(event.currentTarget.value)}
        className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
        aria-label="Due date"
      />
    </div>
  );
}
