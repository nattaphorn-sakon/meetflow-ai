"use client";

import { Plus } from "lucide-react";

type ProjectHeaderProps = {
  count?: number;
  workspaceName?: string;
  onNewProject?: () => void;
};

export default function ProjectHeader({
  count = 6,
  workspaceName = "No workspace",
  onNewProject,
}: ProjectHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-[#111827] sm:text-3xl lg:text-4xl">
          Projects
        </h1>
        <p className="mt-2 text-base text-gray-500 sm:text-lg">
          {count} projects · {workspaceName}
        </p>
      </div>
      <button
        type="button"
        onClick={onNewProject}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-3 text-white transition hover:bg-blue-700 sm:w-auto sm:py-4"
      >
        <Plus size={20} />
        <span className="font-medium">New Project</span>
      </button>
    </div>
  );
}
