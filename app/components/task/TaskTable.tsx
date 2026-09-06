"use client";

import Link from "next/link";
import { Flag } from "lucide-react";
import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileLink from "@/app/components/ui/ProfileLink";
import { taskStatusSolidClass } from "@/lib/task-status";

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

  return (
    <div className="w-full overflow-x-auto rounded-3xl border border-slate-200/80 bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-sm font-semibold text-slate-500">
            <th className="px-6 py-4 font-semibold">Task</th>
            <th className="px-6 py-4 font-semibold">Project</th>
            <th className="px-6 py-4 font-semibold">Assignee</th>
            <th className="px-6 py-4 font-semibold">Priority</th>
            <th className="px-6 py-4 font-semibold">Due</th>
            <th className="px-6 py-4 font-semibold">Status</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {tasks.map((task) => (
            <tr
              key={task.id}
              className="group cursor-pointer transition hover:bg-slate-50/80"
            >
              <td className="px-6 py-4 text-base font-medium text-slate-600">
                <Link
                  href={`/tasks/${task.id}`}
                  className="transition hover:text-blue-600"
                >
                  {task.title}
                </Link>
              </td>

              <td className={`px-6 py-4 text-sm font-medium ${task.projectColor}`}>
                {task.project}
              </td>

              <td className="px-6 py-4">
                <ProfileLink
                  userId={task.assigneeUserId}
                  className="flex min-w-0 items-center gap-2.5"
                >
                  <UserAvatar
                    profileLink={false}
                    userId={task.assigneeUserId}
                    src={task.assigneeProfileImage}
                    name={task.assigneeName ?? task.assignee}
                    email={task.assigneeName ?? task.assignee}
                    initials={task.assigneeInitials}
                    className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-xs font-semibold text-white"
                  />
                  <span className="max-w-[180px] truncate text-sm font-medium text-slate-600 hover:underline">
                    {task.assigneeName ?? task.assignee}
                  </span>
                </ProfileLink>
              </td>

              <td className="px-6 py-4">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Flag size={16} className={getFlagColor(task.priority)} />
                  <span className={getFlagColor(task.priority)}>
                    {task.priority}
                  </span>
                </div>
              </td>

              <td className="px-6 py-4 text-sm font-medium text-slate-500">
                {task.due}
              </td>

              <td className="px-6 py-4">
                <span
                  className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${taskStatusSolidClass(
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
