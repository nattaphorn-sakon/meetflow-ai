"use client";

import { Check } from "lucide-react";

import UserAvatar from "@/app/components/ui/UserAvatar";
import { sameUserId, toUserId } from "@/lib/user-id";
import { getAvatarColor, initialsFromName } from "@/app/lib/avatar";
import type { DirectoryMember } from "@/app/types";

type WorkspaceMemberPickerProps = {
  members: DirectoryMember[];
  selected: DirectoryMember[];
  onChange: (members: DirectoryMember[]) => void;
  query: string;
  onQueryChange: (value: string) => void;
  loading?: boolean;
  excludeIds?: Array<number | string>;
  searchPlaceholder?: string;
  label?: string;
};

function withDbUserId(member: DirectoryMember): DirectoryMember | null {
  const userId = toUserId(member.userId) ?? toUserId(member.id);
  if (!userId) return null;
  return {
    ...member,
    id: String(userId),
    userId,
    initials: member.initials || initialsFromName(member.name),
    color: member.color || getAvatarColor(userId, member.email),
  };
}

export default function WorkspaceMemberPicker({
  members,
  selected,
  onChange,
  query,
  onQueryChange,
  loading = false,
  excludeIds = [],
  searchPlaceholder = "Search members...",
  label = "Project Members",
}: WorkspaceMemberPickerProps) {
  const normalizedSelected = selected
    .map(withDbUserId)
    .filter((item): item is DirectoryMember => item !== null);

  const available = members
    .map(withDbUserId)
    .filter((item): item is DirectoryMember => item !== null)
    .filter((member) => {
      if (excludeIds.some((id) => sameUserId(id, member.userId))) return false;
      const haystack = `${member.name} ${member.email}`.toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    });

  function emit(next: DirectoryMember[]) {
    onChange(
      next
        .map(withDbUserId)
        .filter((item): item is DirectoryMember => item !== null)
    );
  }

  function toggle(member: DirectoryMember) {
    const normalized = withDbUserId(member);
    if (!normalized?.userId) return;
    const exists = normalizedSelected.some((item) =>
      sameUserId(item.userId, normalized.userId)
    );
    emit(
      exists
        ? normalizedSelected.filter(
            (item) => !sameUserId(item.userId, normalized.userId)
          )
        : [...normalizedSelected, normalized]
    );
  }

  function remove(member: DirectoryMember) {
    emit(
      normalizedSelected.filter(
        (item) => !sameUserId(item.userId, member.userId ?? member.id)
      )
    );
  }

  return (
    <div className="space-y-3">
      {normalizedSelected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {normalizedSelected.map((member) => (
            <span
              key={String(member.userId)}
              className="inline-flex items-center gap-2 rounded-full bg-blue-50 py-1 pl-1 pr-2 text-xs text-blue-700"
            >
              <UserAvatar
                profileLink={false}
                src={member.profileImage}
                userId={member.userId}
                email={member.email}
                name={member.name}
                className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full text-[10px] text-white"
              />
              <span className="max-w-[140px] truncate">{member.name}</span>
              <button
                type="button"
                onClick={() => remove(member)}
                className="rounded-full px-1 text-blue-500 hover:text-blue-800"
                aria-label={`Remove ${member.name}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <div>
        {label ? (
          <label className="mb-2 block text-sm font-medium text-gray-700">
            {label}
          </label>
        ) : null}
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={searchPlaceholder}
          className="h-11 w-full rounded-full border border-slate-200 px-4 text-sm outline-none focus:border-blue-500"
        />
      </div>
      {loading && <p className="text-sm text-gray-500">Loading members...</p>}
      {!loading && members.length === 0 && (
        <p className="text-sm text-gray-500">No members in this workspace.</p>
      )}
      {!loading && members.length > 0 && available.length === 0 && (
        <p className="text-sm text-gray-500">No matching members.</p>
      )}
      <div className="max-h-56 space-y-2 overflow-y-auto">
        {available.map((member) => {
          const active = normalizedSelected.some((item) =>
            sameUserId(item.userId, member.userId)
          );
          return (
            <button
              key={String(member.userId)}
              type="button"
              onClick={() => toggle(member)}
              className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? "border-blue-600 bg-blue-50"
                  : "border-slate-200 hover:border-blue-300"
              }`}
            >
              <div
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  active ? "border-blue-600 bg-blue-600" : "border-gray-300"
                }`}
              >
                {active && <Check size={12} className="text-white" />}
              </div>
              <UserAvatar
                profileLink={false}
                src={member.profileImage}
                userId={member.userId}
                email={member.email}
                name={member.name}
                className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-xs text-white"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{member.name}</p>
                <p className="truncate text-xs text-gray-500">{member.email}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
