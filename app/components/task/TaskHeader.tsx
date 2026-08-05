"use client";

import { Plus } from "lucide-react";

type TaskHeaderProps = {
  viewMode?: "kanban" | "table";
  onViewChange?: (mode: "kanban" | "table") => void;
  onNewTaskClick?: () => void;
  totalTasks?: number;
  completedTasks?: number;
};

export default function TaskHeader({
  viewMode = "kanban",
  onViewChange,
  onNewTaskClick,
  totalTasks = 8,
  completedTasks = 2,
}: TaskHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* ฝั่งซ้าย: Title & Subtitle */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Task Board</h1>
        <p className="mt-1 text-xs text-slate-500">
          {totalTasks} tasks · {completedTasks} completed
        </p>
      </div>

      {/* ฝั่งขวา: View Toggle & New Task Button */}
      <div className="flex items-center gap-3">
        {/* Toggle Kanban / Table */}
        <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-medium text-slate-500">
          <button
            onClick={() => onViewChange?.("kanban")}
            className={`rounded-lg px-3 py-1.5 transition ${
              viewMode === "kanban"
                ? "bg-white text-slate-900 shadow-sm font-semibold"
                : "hover:text-slate-900"
            }`}
          >
            Kanban
          </button>
          <button
            onClick={() => onViewChange?.("table")}
            className={`rounded-lg px-3 py-1.5 transition ${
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
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 shadow-sm"
        >
          <Plus size={16} />
          <span>New Task</span>
        </button>
      </div>
    </div>
  );
}
