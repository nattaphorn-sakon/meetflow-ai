"use client";

import { Users, MoreHorizontal, Crown, FolderKanban } from "lucide-react";

type WorkspaceCardProps = {
  name: string;
  owner: string;
  plan: string;
  members: number;
  projects: number;
  color: string;
  active?: boolean;
};

export default function WorkspaceCard({
  name,
  owner,
  plan,
  members,
  projects,
  color,
  active = false,
}: WorkspaceCardProps) {
  return (
    <div
      className={`group rounded-3xl border bg-white p-6 transition-all duration-300 hover:-translate-y-1  ${
        active
          ? "border-blue-500 ring-2 ring-blue-100"
          : "border-gray-200 hover:border-blue-300"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl ${color} text-xl font-bold text-white shadow`}
          >
            {name.charAt(0)}
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900">{name}</h3>

            <div className="mt-1 flex items-center gap-2">
              {owner === "Owner" && (
                <Crown className="h-4 w-4 fill-amber-400 text-amber-400" />
              )}

              <span className="text-sm text-gray-500">{owner}</span>

              <span className="text-gray-300">•</span>

              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
                {plan}
              </span>
            </div>
          </div>
        </div>

        <button className="rounded-xl p-2 transition hover:bg-gray-100">
          <MoreHorizontal size={18} className="text-gray-500" />
        </button>
      </div>

      {/* Divider */}
      <div className="my-6 border-t border-gray-100" />

      {/* Footer */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl bg-gray-50 p-4">
          <div className="flex items-center gap-2 text-gray-500">
            <Users size={18} />
            <span className="text-sm">Members</span>
          </div>

          <p className="mt-2 text-2xl font-medium text-gray-900">
            {members}
          </p>
        </div>

        <div className="rounded-2xl bg-gray-50 p-4">
          <div className="flex items-center gap-2 text-gray-500">
            <FolderKanban size={18} />
            <span className="text-sm">Projects</span>
          </div>

          <p className="mt-2 text-2xl font-medium text-gray-900">
            {projects}
          </p>
        </div>
      </div>
    </div>
  );
}