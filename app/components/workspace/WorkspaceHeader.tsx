"use client";

import { Plus } from "lucide-react";
export default function WorkspaceHeader() {
  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="-ml-7 -mt-8 text-3xl font-semibold text-[#111827]">
          Workspaces
        </h1>

        <p className="-ml-7 mt-1 text-l text-[#64748B]">
          Manage your workspaces and team members
        </p>
      </div>

      <button
  className=" -mt-5 flex h-12 items-center rounded-full bg-blue-600 px-7 text-base font-semibold text-white transition hover:bg-blue-700"
>
  <Plus className="mr-2 h-5 w-5" />
  New Workspace
</button>
    </div>
  );
}