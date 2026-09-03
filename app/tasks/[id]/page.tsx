"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Calendar,
  Paperclip,
  Send,
  Activity as ActivityIcon,
} from "lucide-react";
import Sidebar from "@/app/components/sidebar/Sidebar";
import Topbar from "@/app/components/navbar/Topbar";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { createId } from "@/app/lib/ids";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { LivePersonLabel } from "@/app/components/ui/LivePersonLabel";
import type { TaskPriority, TaskStatus } from "@/app/types";

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { tasks, updateTask, profile } = useApp();
  const { showToast } = useToast();
  const task = tasks.find((item) => item.id === Number(params.id));
  const [commentText, setCommentText] = useState("");

  const comments = useMemo(() => task?.comments ?? [], [task]);

  if (!task) {
    return (
      <div className="app-shell flex min-h-screen">
        <Sidebar />
        <div className="ml-64 p-6">
          <p>Task not found.</p>
          <button type="button" className="mt-4 text-blue-600" onClick={() => router.push("/tasks")}>
            Back to Tasks
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell flex min-h-screen w-full">
      <Sidebar />
      <div className="ml-64 flex min-h-screen flex-1 flex-col">
        <Topbar />
        <main className="flex w-full flex-1 flex-col gap-6 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="flex flex-col gap-6 lg:col-span-2">
              <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-blue-600">
                    {task.project}
                  </span>
                  <span>/</span>
                  <span>TASK-{task.id}</span>
                  {task.createdFromMeeting && (
                    <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-indigo-600">
                      Created from Meeting
                    </span>
                  )}
                </div>
                <h1 className="text-xl font-bold leading-snug text-slate-900">{task.title}</h1>
                <div className="space-y-3 pt-1 text-xs leading-relaxed text-slate-600">
                  <p>{task.description || "No description yet."}</p>
                </div>
              </div>

              <div className="flex flex-col gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <h2 className="text-sm font-bold text-slate-800">
                  Comments <span className="font-normal text-slate-400">({comments.length})</span>
                </h2>
                <div className="flex flex-col gap-4">
                  {comments.map((comment) => (
                    <div key={comment.id} className="flex gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${comment.authorColor}`}
                      >
                        {comment.authorInitials}
                      </div>
                      <div className="flex flex-1 flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">{comment.author}</span>
                          <span className="text-[10px] text-slate-400">{comment.time}</span>
                        </div>
                        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                          {comment.text}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                    {profile.firstName[0]}
                    {profile.lastName[0]}
                  </div>
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(event) => setCommentText(event.target.value)}
                      placeholder="Add a comment..."
                      className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-xs text-slate-700 outline-none transition focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!commentText.trim()) return;
                        updateTask(task.id, {
                          comments: [
                            ...comments,
                            {
                              id: createId("c"),
                              author: `${profile.firstName} ${profile.lastName}`,
                              authorInitials: `${profile.firstName[0]}${profile.lastName[0]}`,
                              authorColor: "bg-blue-600",
                              text: commentText.trim(),
                              time: "Just now",
                            },
                          ],
                        });
                        setCommentText("");
                        showToast("Comment added");
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-blue-600 p-1.5 text-white transition hover:bg-blue-700"
                    >
                      <Send size={12} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <ActivityIcon size={16} className="text-slate-400" />
                  <span>Activity</span>
                </div>
                <div className="flex flex-col gap-3 pl-1 text-xs text-slate-500">
                  {task.createdFromMeeting && (
                    <div>Task created from {task.createdFromMeeting}</div>
                  )}
                  <div>Assigned to {task.assignee}</div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Status
                  </label>
                  <select
                    value={task.status}
                    onChange={(event) =>
                      updateTask(task.id, { status: event.target.value as TaskStatus })
                    }
                    className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-blue-600 outline-none"
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Done">Done</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Priority
                  </label>
                  <select
                    value={task.priority}
                    onChange={(event) =>
                      updateTask(task.id, {
                        priority: event.target.value as TaskPriority,
                      })
                    }
                    className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 outline-none"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Assignee
                  </label>
                  <div className="flex items-center gap-2.5 rounded-full border border-slate-100 bg-slate-50/80 p-2">
                    <UserAvatar
                      userId={task.assigneeUserId}
                      src={task.assigneeProfileImage}
                      name={task.assignee}
                      email={task.assignee}
                      initials={task.assigneeInitials}
                      className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full text-[10px] font-bold text-white"
                    />
                    <span className="text-xs font-semibold text-slate-800">
                      <LivePersonLabel userId={task.assigneeUserId} name={task.assignee} />
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Due Date
                  </label>
                  <div className="flex items-center gap-2 rounded-full border border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs text-slate-700">
                    <Calendar size={14} className="text-slate-400" />
                    <span>{task.due}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Project
                  </label>
                  <div className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/60 px-4 py-2.5 text-xs font-medium text-blue-600">
                    <span className="h-2 w-2 rounded bg-blue-600" />
                    <span>{task.project}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Paperclip size={14} className="text-slate-400" />
                    <span>Attachments</span>
                  </div>
                  <span className="text-[11px] text-slate-400">0 files</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
