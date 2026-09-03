"use client";

import { CheckCircle2, Circle, Clock3 } from "lucide-react";
import type { Project } from "@/app/types";

type RecentTasksProps = {
  project: Pick<Project, "recentTasks">;
  onViewAll?: () => void;
  onAdd?: () => void;
};

export default function RecentTasks({
  project,
  onViewAll,
  onAdd,
}: RecentTasksProps) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Recent Tasks</h2>
        <div className="flex gap-4">
          {onAdd && (
            <button type="button" onClick={onAdd} className="text-blue-600 hover:text-blue-700">
              Add Task
            </button>
          )}
          <button
            type="button"
            onClick={onViewAll}
            className="text-blue-600 hover:text-blue-700"
          >
            View All
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {project.recentTasks.length === 0 && (
          <p className="text-sm text-gray-500">No tasks yet.</p>
        )}
        {project.recentTasks.map((task) => (
          <div
            key={task.title}
            className="flex items-center justify-between rounded-2xl border border-gray-100 p-4 transition hover:bg-gray-50"
          >
            <div className="flex items-center gap-4">
              {task.status === "Completed" && (
                <CheckCircle2 className="text-green-600" size={22} />
              )}
              {task.status === "In Progress" && (
                <Clock3 className="text-blue-600" size={22} />
              )}
              {task.status === "To Do" && (
                <Circle className="text-gray-400" size={22} />
              )}
              <div>
                <h3 className="font-medium text-gray-900">{task.title}</h3>
                <p className="text-sm text-gray-500">{task.assignee}</p>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                task.status === "Completed"
                  ? "bg-green-100 text-green-600"
                  : task.status === "In Progress"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-gray-100 text-gray-600"
              }`}
            >
              {task.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
