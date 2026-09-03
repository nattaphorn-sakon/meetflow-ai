"use client";

import { Plus } from "lucide-react";

type TaskColumnProps = {
  title: string;
  count: number;
  dotColor: string; // เช่น bg-slate-400, bg-blue-500, bg-emerald-500
  children: React.ReactNode;
};

export default function TaskColumn({
  title,
  count,
  dotColor,
  children,
}: TaskColumnProps) {
  return (
    <div className="flex flex-1 flex-col gap-4 min-w-[280px]">
      {/* Column Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
          <h2 className="text-base font-semibold text-slate-700">{title}</h2>
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-slate-100 px-1.5 text-xs font-semibold text-slate-600">
            {count}
          </span>
        </div>

        {/* Add Quick Task Button */}
        <button className="text-slate-400 transition hover:text-slate-600">
          <Plus size={16} />
        </button>
      </div>

      {/* Cards List Container */}
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}
