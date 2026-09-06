"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import { TASK_STATUS_UI, taskStatusSolidClass } from "@/lib/task-status";
import type { TaskStatus } from "@/app/types";

type StatusSelectProps = {
  value: TaskStatus;
  onChange: (status: TaskStatus) => void;
  disabled?: boolean;
  size?: "sm" | "md";
};

export default function StatusSelect({
  value,
  onChange,
  disabled = false,
  size = "md",
}: StatusSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const compact = size === "sm";

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full items-center justify-between rounded-full px-4 font-medium text-white outline-none transition disabled:cursor-not-allowed disabled:opacity-60 ${taskStatusSolidClass(
          value
        )} ${compact ? "h-9 text-sm" : "h-11 text-sm"}`}
      >
        <span>{value}</span>
        <ChevronDown size={14} className="shrink-0 text-white/90" />
      </button>
      {open ? (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 shadow-lg">
          {TASK_STATUS_UI.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                onChange(status);
                setOpen(false);
              }}
              className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                status === value ? "bg-slate-50" : "hover:bg-slate-50"
              }`}
            >
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-white ${taskStatusSolidClass(
                  status
                )}`}
              >
                {status}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
