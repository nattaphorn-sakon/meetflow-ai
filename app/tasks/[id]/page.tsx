"use client";

import { useState } from "react";
import {
  Calendar,
  Paperclip,
  Send,
  Activity as ActivityIcon,
} from "lucide-react";
import Sidebar from "@/app/components/sidebar/Sidebar";
import Topbar from "@/app/components/navbar/Topbar";

export default function TaskDetailPage() {
  const [commentText, setCommentText] = useState("");
  const [status, setStatus] = useState("In Progress");
  const [priority, setPriority] = useState("High");

  return (
    <div className="flex min-h-screen w-full bg-slate-50">
      {/* 1. Sidebar ด้านซ้าย */}
      <Sidebar />

      {/* 2. เนื้อหาหลักฝั่งขวา */}
      <div className="flex flex-1 flex-col ml-64 min-h-screen">
        <Topbar />

        <main className="flex-1 p-8 flex flex-col gap-6 overflow-y-auto">
          {/* Main Grid Layout (ฝั่งซ้ายเนื้อหา/คอมเมนต์/Activity + ฝั่งขวา Details/Attachments) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* ================= ฝั่งซ้าย (2/3 ของหน้าจอ) ================= */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              
              {/* Task Title & Description Card */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                  <span className="text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                    Q4 Launch
                  </span>
                  <span>/</span>
                  <span>TASK-042</span>
                </div>

                <h1 className="text-xl font-bold text-slate-900 leading-snug">
                  Setup CI/CD pipeline for automated testing
                </h1>

                <div className="text-xs text-slate-600 leading-relaxed space-y-3 pt-1">
                  <p>
                    Set up a complete CI/CD pipeline using GitHub Actions that
                    automatically runs tests, builds, and deploys the application on
                    each pull request and merge to main.
                  </p>
                  <p>
                    The pipeline should include unit tests, integration tests, code
                    quality checks (ESLint, TypeScript), and automated deployment
                    to staging on PR merge. Production deployment requires manual
                    approval.
                  </p>
                </div>
              </div>

              {/* Comments Section */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col gap-5">
                <h2 className="text-sm font-bold text-slate-800">
                  Comments <span className="text-slate-400 font-normal">(3)</span>
                </h2>

                {/* Comments List */}
                <div className="flex flex-col gap-4">
                  {/* Comment 1 */}
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white">
                      MC
                    </div>
                    <div className="flex flex-col gap-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          Mike Chen
                        </span>
                        <span className="text-[10px] text-slate-400">
                          2h ago
                        </span>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-600 leading-relaxed border border-slate-100">
                        I've started working on this. The main challenge is handling
                        the refresh token edge case.
                      </div>
                    </div>
                  </div>

                  {/* Comment 2 */}
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                      SJ
                    </div>
                    <div className="flex flex-col gap-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          Sarah Johnson
                        </span>
                        <span className="text-[10px] text-slate-400">
                          1h ago
                        </span>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-600 leading-relaxed border border-slate-100">
                        Good catch on the refresh token. We should also make sure we
                        handle the session timeout correctly.
                      </div>
                    </div>
                  </div>

                  {/* Comment 3 */}
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-white">
                      EW
                    </div>
                    <div className="flex flex-col gap-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          Emma Wilson
                        </span>
                        <span className="text-[10px] text-slate-400">
                          30m ago
                        </span>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3 text-xs text-slate-600 leading-relaxed border border-slate-100">
                        I'll review the design implications once the implementation is
                        done. Let me know if you need the updated specs.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Add Comment Input */}
                <div className="flex gap-3 pt-2 items-center">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                    SJ
                  </div>
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Add a comment..."
                      className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-xs text-slate-700 outline-none transition focus:border-blue-500"
                    />
                    <button className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-blue-600 p-1.5 text-white hover:bg-blue-700 transition">
                      <Send size={12} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Activity Timeline Section */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                  <ActivityIcon size={16} className="text-slate-400" />
                  <span>Activity</span>
                </div>

                <div className="flex flex-col gap-3 text-xs text-slate-500 pl-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                      <span>
                        <strong className="text-slate-700 font-semibold">Mike Chen</strong> changed status to In Progress
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">2h ago</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                      <span>
                        <strong className="text-slate-700 font-semibold">Sarah Johnson</strong> assigned task to Mike Chen
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">3h ago</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                      <span>Task created from Q4 Roadmap meeting</span>
                    </div>
                    <span className="text-[10px] text-slate-400">5h ago</span>
                  </div>
                </div>
              </div>

            </div>

            {/* ================= ฝั่งขวา Side Panel Details (1/3 ของหน้าจอ) ================= */}
            <div className="flex flex-col gap-6">
              
              {/* Properties Panel */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col gap-5">
                {/* Status */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-blue-600 outline-none transition focus:border-blue-500"
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Done">Done</option>
                  </select>
                </div>

                {/* Priority */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-500"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                {/* Assignee */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                    Assignee
                  </label>
                  <div className="flex items-center gap-2.5 rounded-full bg-slate-50/80 p-2 border border-slate-100">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-[10px] font-bold text-white">
                      MC
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      Mike Chen
                    </span>
                  </div>
                </div>

                {/* Due Date */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                    Due Date
                  </label>
                  <div className="flex items-center gap-2 rounded-full bg-slate-50/80 px-4 py-2.5 text-xs text-slate-700 border border-slate-100">
                    <Calendar size={14} className="text-slate-400" />
                    <span>July 11, 2026</span>
                  </div>
                </div>

                {/* Project */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                    Project
                  </label>
                  <div className="flex items-center gap-2 rounded-full bg-blue-50/60 px-4 py-2.5 text-xs font-medium text-blue-600 border border-blue-100">
                    <span className="h-2 w-2 rounded bg-blue-600" />
                    <span>Q4 Product Launch</span>
                  </div>
                </div>
              </div>

              {/* Attachments Panel */}
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Paperclip size={14} className="text-slate-400" />
                    <span>Attachments</span>
                  </div>
                  <span className="text-[11px] text-slate-400">2 files</span>
                </div>

                <div className="flex flex-col gap-2.5">
                  {/* File 1 */}
                  <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/60 p-3 hover:bg-slate-100/80 transition cursor-pointer">
                    <Paperclip size={14} className="text-blue-500" />
                    <span className="text-xs text-slate-700 font-medium truncate">
                      github-actions-guide.pdf
                    </span>
                  </div>

                  {/* File 2 */}
                  <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/60 p-3 hover:bg-slate-100/80 transition cursor-pointer">
                    <Paperclip size={14} className="text-blue-500" />
                    <span className="text-xs text-slate-700 font-medium truncate">
                      ci-pipeline-diagram.png
                    </span>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </main>
      </div>
    </div>
  );
}
