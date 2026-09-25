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
    <div className="flex w-[calc(100vw-2rem)] shrink-0 snap-start flex-col gap-4 sm:w-auto sm:min-w-[280px] sm:flex-1">
      {/* Column Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${dotColor}`} />
          <h2 className="text-lg font-medium text-slate-600">{title}</h2>
          <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-slate-100 px-2 text-sm font-medium text-slate-500">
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
