"use client";

import { Plus } from "lucide-react";

type TaskHeaderProps = {
  viewMode?: "kanban" | "table";
  onViewChange?: (mode: "kanban" | "table") => void;
  onNewTaskClick?: () => void;
};

export default function TaskHeader({
  viewMode = "kanban",
  onViewChange,
  onNewTaskClick,
}: TaskHeaderProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
        {/* Toggle Kanban / Table */}
        <div className="flex h-11 items-center rounded-xl bg-slate-100 p-1 text-sm font-medium text-slate-500">
          <button
            onClick={() => onViewChange?.("kanban")}
            className={`flex h-9 items-center rounded-lg px-5 transition ${
              viewMode === "kanban"
                ? "bg-white text-slate-900 shadow-sm font-semibold"
                : "hover:text-slate-900"
            }`}
          >
            Kanban
          </button>
          <button
            onClick={() => onViewChange?.("table")}
            className={`flex h-9 items-center rounded-lg px-5 transition ${
              viewMode === "table"
                ? "bg-white text-slate-900 shadow-sm font-semibold"
                : "hover:text-slate-900"
            }`}
          >
            Table
          </button>
        </div>

        {/* New Task Button */}
        <button
          onClick={onNewTaskClick}
          className="flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus size={16} />
          <span>New Task</span>
        </button>
    </div>
  );
}
