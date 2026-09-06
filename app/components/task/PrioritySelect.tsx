"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import {
  TASK_PRIORITY_UI,
  mapTaskPriorityToUi,
  taskPriorityTextClass,
  type TaskPriorityUi,
} from "@/lib/task-status";

type PrioritySelectProps = {
  value: string;
  onChange: (priority: TaskPriorityUi) => void;
  disabled?: boolean;
};

export default function PrioritySelect({
  value,
  onChange,
  disabled = false,
}: PrioritySelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = mapTaskPriorityToUi(value);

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
        className="flex h-11 w-full items-center justify-between rounded-full border border-slate-200 bg-white px-4 text-sm font-medium outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className={taskPriorityTextClass(selected)}>{selected}</span>
        <ChevronDown size={14} className="shrink-0 text-slate-400" />
      </button>
      {open ? (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 shadow-lg">
          {TASK_PRIORITY_UI.map((priority) => (
            <button
              key={priority}
              type="button"
              onClick={() => {
                onChange(priority);
                setOpen(false);
              }}
              className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                priority === selected ? "bg-slate-50" : "hover:bg-slate-50"
              }`}
            >
              <span className={taskPriorityTextClass(priority)}>{priority}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
