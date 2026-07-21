"use client";

import { Users, MoreHorizontal, Crown } from "lucide-react";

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
      className={`-ml-7 group relative rounded-3xl border bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
        active
          ? "border-blue-400 ring-2 ring-blue-400"
          : "border-gray-200"
      }`}
    >
      {/* Top */}
      <div className="mb- flex items-start justify-between">
        <div
          className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-bold text-white ${color}`}
        >
          {name.charAt(0)}
        </div>

        <div className="flex items-center gap-3">
          {owner === "Owner" && (
            <Crown className="h-5 w-5 fill-amber-400 text-amber-400" />
          )}

          <button className="text-gray-400 transition hover:text-gray-700">
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>

      {/* Title */}
      <h3 className="text-2xl font-semibold text-[#111827]">{name}</h3>

      <p className="mt-2 text-base text-gray-500">
        {owner} · {plan}
      </p>

      {/* Footer */}
      <div className="mt-8 flex items-center gap-6 text-[15px] text-gray-600">
        <div className="flex items-center gap-2">
          <Users size={16} />
          <span>{members}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
          <span>{projects} projects</span>
        </div>
      </div>
    </div>
  );
}