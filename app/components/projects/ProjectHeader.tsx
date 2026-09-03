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
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-4xl font-bold text-[#111827]">Projects</h1>
        <p className="mt-2 text-lg text-gray-500">
          {count} projects · {workspaceName}
        </p>
      </div>
      <button
        type="button"
        onClick={onNewProject}
        className="flex items-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-4 text-white transition hover:bg-blue-700"
      >
        <Plus size={20} />
        <span className="font-medium">New Project</span>
      </button>
    </div>
  );
}
