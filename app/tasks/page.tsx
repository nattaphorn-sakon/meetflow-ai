"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import Sidebar from "@/app/components/sidebar/Sidebar";
import Topbar from "@/app/components/navbar/Topbar"; 
import TaskHeader from "@/app/components/task/TaskHeader";
import TaskColumn from "@/app/components/task/TaskColumn";
import TaskCard from "@/app/components/task/TaskCard";

export default function TasksPage() {
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="flex min-h-screen w-full bg-slate-50">
      {/* 1. Sidebar ด้านซ้าย */}
      <Sidebar />

      {/* 2. โซนฝั่งขวา (ดันระยะ ml-64 หลบ Sidebar) */}
      <div className="flex flex-1 flex-col ml-64 min-h-screen">
        
        {/* แปะ Topbar ไว้บนสุด */}
        <Topbar />

        {/* เนื้อหาหน้า Tasks */}
        <main className="flex-1 p-8 flex flex-col gap-6 overflow-y-auto">
          {/* Header */}
          <TaskHeader
            viewMode={viewMode}
            onViewChange={(mode) => setViewMode(mode)}
            totalTasks={8}
            completedTasks={2}
          />

          {/* Search Input */}
          <div className="relative max-w-sm">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs text-slate-700 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Kanban Board */}
          {viewMode === "kanban" ? (
            <div className="flex gap-6 overflow-x-auto pb-4">
              <TaskColumn title="To Do" count={3} dotColor="bg-slate-400">
                <TaskCard
                  tag="Mobile App"
                  tagColor="bg-purple-50 text-purple-600"
                  title="Review API contracts"
                  priority="High"
                  date="Jul 11"
                  assigneeInitials="MC"
                  assigneeColor="bg-purple-600"
                />
                <TaskCard
                  tag="Design System"
                  tagColor="bg-emerald-50 text-emerald-600"
                  title="Update design tokens"
                  priority="Low"
                  date="Jul 14"
                  assigneeInitials="EW"
                  assigneeColor="bg-emerald-500"
                />
                <TaskCard
                  tag="Q4 Launch"
                  tagColor="bg-pink-50 text-pink-600"
                  title="User testing session prep"
                  priority="Medium"
                  date="Jul 15"
                  assigneeInitials="PP"
                  assigneeColor="bg-pink-500"
                />
              </TaskColumn>

              <TaskColumn title="In Progress" count={3} dotColor="bg-blue-500">
                <TaskCard
                  tag="Mobile App"
                  tagColor="bg-amber-50 text-amber-600"
                  title="Write unit tests for auth"
                  priority="Medium"
                  date="Jul 12"
                  assigneeInitials="JL"
                  assigneeColor="bg-amber-500"
                />
                <TaskCard
                  tag="Q4 Launch"
                  tagColor="bg-purple-50 text-purple-600"
                  title="Setup CI/CD pipeline"
                  priority="High"
                  date="Jul 11"
                  assigneeInitials="MC"
                  assigneeColor="bg-purple-600"
                />
                <TaskCard
                  tag="API Docs"
                  tagColor="bg-emerald-50 text-emerald-600"
                  title="API Documentation"
                  priority="Medium"
                  date="Jul 18"
                  assigneeInitials="EW"
                  assigneeColor="bg-emerald-500"
                />
              </TaskColumn>

              <TaskColumn title="Done" count={2} dotColor="bg-emerald-500">
                <TaskCard
                  tag="Q4 Launch"
                  tagColor="bg-blue-50 text-blue-600"
                  title="Design homepage mockup"
                  priority="High"
                  date="Jul 10"
                  assigneeInitials="SJ"
                  assigneeColor="bg-blue-600"
                />
                <TaskCard
                  tag="Marketing"
                  tagColor="bg-blue-50 text-blue-600"
                  title="SEO audit and fixes"
                  priority="Low"
                  date="Jul 20"
                  assigneeInitials="SJ"
                  assigneeColor="bg-blue-600"
                />
              </TaskColumn>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              Table View Component
            </div>
          )}
        </main>
      </div>
    </div>
  );
}