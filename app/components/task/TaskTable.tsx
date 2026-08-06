"use client";

import Link from "next/link";
import { Flag } from "lucide-react";

type TaskItem = {
  id: string | number;
  title: string;
  project: string;
  projectColor: string;
  assigneeInitials: string;
  assigneeColor: string;
  priority: "High" | "Medium" | "Low";
  due: string;
  status: "To Do" | "In Progress" | "Done";
};

type TaskTableProps = {
  tasks?: TaskItem[];
};

// ข้อมูลจำลองตั้งต้นตามรูปตัวอย่าง
const defaultTasks: TaskItem[] = [
  {
    id: "1",
    title: "Design homepage mockup",
    project: "Q4 Launch",
    projectColor: "text-blue-600",
    assigneeInitials: "SJ",
    assigneeColor: "bg-blue-600",
    priority: "High",
    due: "Jul 10",
    status: "Done",
  },
  {
    id: "2",
    title: "Review API contracts",
    project: "Mobile App",
    projectColor: "text-purple-600",
    assigneeInitials: "MC",
    assigneeColor: "bg-purple-600",
    priority: "High",
    due: "Jul 11",
    status: "To Do",
  },
  {
    id: "3",
    title: "Write unit tests for auth",
    project: "Mobile App",
    projectColor: "text-amber-600",
    assigneeInitials: "JL",
    assigneeColor: "bg-amber-500",
    priority: "Medium",
    due: "Jul 12",
    status: "In Progress",
  },
  {
    id: "4",
    title: "Update design tokens",
    project: "Design System",
    projectColor: "text-emerald-600",
    assigneeInitials: "EW",
    assigneeColor: "bg-emerald-500",
    priority: "Low",
    due: "Jul 14",
    status: "To Do",
  },
  {
    id: "5",
    title: "Setup CI/CD pipeline",
    project: "Q4 Launch",
    projectColor: "text-purple-600",
    assigneeInitials: "MC",
    assigneeColor: "bg-purple-600",
    priority: "High",
    due: "Jul 11",
    status: "In Progress",
  },
  {
    id: "6",
    title: "User testing session prep",
    project: "Q4 Launch",
    projectColor: "text-pink-600",
    assigneeInitials: "PP",
    assigneeColor: "bg-pink-500",
    priority: "Medium",
    due: "Jul 15",
    status: "To Do",
  },
  {
    id: "7",
    title: "SEO audit and fixes",
    project: "Marketing",
    projectColor: "text-blue-600",
    assigneeInitials: "SJ",
    assigneeColor: "bg-blue-600",
    priority: "Low",
    due: "Jul 20",
    status: "Done",
  },
  {
    id: "8",
    title: "API Documentation",
    project: "API Docs",
    projectColor: "text-emerald-600",
    assigneeInitials: "EW",
    assigneeColor: "bg-emerald-500",
    priority: "Medium",
    due: "Jul 18",
    status: "In Progress",
  },
];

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
                <div
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${task.assigneeColor}`}
                >
                  {task.assigneeInitials}
                </div>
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
