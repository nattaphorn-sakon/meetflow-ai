"use client";

import Link from "next/link";
import { Flag } from "lucide-react";
import UserAvatar from "@/app/components/ui/UserAvatar";

type TaskItem = {
  id: string | number;
  title: string;
  project: string;
  projectColor: string;
  assigneeInitials: string;
  assigneeColor: string;
  assigneeUserId?: number | null;
  assigneeName?: string;
  assigneeProfileImage?: string | null;
  assignee?: string;
  priority: "High" | "Medium" | "Low";
  due: string;
  status: "To Do" | "In Progress" | "Done";
};

type TaskTableProps = {
  tasks?: TaskItem[];
};

const defaultTasks: TaskItem[] = [];

export default function TaskTable({ tasks = defaultTasks }: TaskTableProps) {
  const getFlagColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "text-red-500";
      case "Medium":
        return "text-amber-500";
      case "Low":
        return "text-emerald-500";
      default:
        return "text-slate-400";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Done":
        return "bg-emerald-50 text-emerald-600";
      case "In Progress":
        return "bg-blue-50 text-blue-600";
      case "To Do":
        return "bg-slate-100 text-slate-600";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  return (
    <div className="w-full overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-sm">
      <table className="w-full text-left text-xs">
        {/* Table Header */}
        <thead>
          <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400">
            <th className="px-6 py-4 font-bold">Task</th>
            <th className="px-6 py-4 font-bold">Project</th>
            <th className="px-6 py-4 font-bold">Assignee</th>
            <th className="px-6 py-4 font-bold">Priority</th>
            <th className="px-6 py-4 font-bold">Due</th>
            <th className="px-6 py-4 font-bold">Status</th>
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="divide-y divide-slate-100">
          {tasks.map((task) => (
            <tr
              key={task.id}
              className="group transition hover:bg-slate-50/80 cursor-pointer"
            >
              {/* Task Title (Clickable) */}
              <td className="px-6 py-4 font-medium text-slate-800">
                <Link
                  href={`/tasks/${task.id}`}
                  className="hover:text-blue-600 transition"
                >
                  {task.title}
                </Link>
              </td>

              {/* Project */}
              <td className={`px-6 py-4 font-medium ${task.projectColor}`}>
                {task.project}
              </td>

              {/* Assignee Avatar */}
              <td className="px-6 py-4">
                <UserAvatar
                  userId={task.assigneeUserId}
                  src={task.assigneeProfileImage}
                  name={task.assigneeName ?? task.assignee}
                  email={task.assigneeName ?? task.assignee}
                  initials={task.assigneeInitials}
                  className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full text-[10px] font-bold text-white"
                />
              </td>

              {/* Priority Flag */}
              <td className="px-6 py-4">
                <div className="flex items-center gap-1 font-medium">
                  <Flag
                    size={14}
                    className={getFlagColor(task.priority)}
                  />
                  <span className={getFlagColor(task.priority)}>
                    {task.priority}
                  </span>
                </div>
              </td>

              {/* Due Date */}
              <td className="px-6 py-4 text-slate-400 font-medium">
                {task.due}
              </td>

              {/* Status Badge */}
              <td className="px-6 py-4">
                <span
                  className={`inline-block rounded-full px-3 py-1 text-[11px] font-medium ${getStatusBadge(
                    task.status
                  )}`}
                >
                  {task.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
