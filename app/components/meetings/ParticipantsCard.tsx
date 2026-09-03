"use client";

import { Users } from "lucide-react";
import { useState } from "react";

import WorkspaceMemberPicker from "@/app/components/members/WorkspaceMemberPicker";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { toUserId } from "@/lib/user-id";
import type { DirectoryMember } from "@/app/types";

type ParticipantsCardProps = {
  members?: DirectoryMember[];
  selectedIds?: string[];
  selectedMembers?: DirectoryMember[];
  onChange?: (ids: string[]) => void;
  onMembersChange?: (members: DirectoryMember[]) => void;
};

export default function ParticipantsCard({
  members,
  selectedIds,
  selectedMembers,
  onChange,
  onMembersChange,
}: ParticipantsCardProps) {
  const { directory, membersLoading } = useApp();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const source = members && members.length > 0 ? members : directory;
  const selected =
    selectedMembers ??
    source.filter((member) => (selectedIds ?? []).includes(member.id));
  const currentUserId = toUserId(user?.userId) ?? toUserId(user?.id);

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <div className="mb-6 flex items-center gap-2">
        <Users size={20} />
        <h2 className="text-2xl font-semibold">Participants</h2>
      </div>
      <WorkspaceMemberPicker
        members={source}
        selected={selected}
        onChange={(next) => {
          onMembersChange?.(next);
          onChange?.(next.map((item) => item.id));
        }}
        query={query}
        onQueryChange={setQuery}
        loading={membersLoading}
        excludeIds={currentUserId ? [currentUserId] : []}
        label=""
        searchPlaceholder="Search members..."
      />
    </div>
  );
}
