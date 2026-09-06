"use client";

import { useState } from "react";
import Link from "next/link";

import UserAvatar from "@/app/components/ui/UserAvatar";
import {
  searchUserToMember,
  useMemberSearch,
  type MemberSearchScope,
  type SearchUser,
} from "@/app/hooks/useMemberSearch";

type MemberEmailSearchProps = {
  open?: boolean;
  onAdd: (user: SearchUser) => void | Promise<void>;
  addingId?: number | null;
  excludeIds?: number[];
  scope?: MemberSearchScope;
  workspaceId?: number;
};

export default function MemberEmailSearch({
  open = true,
  onAdd,
  addingId = null,
  excludeIds = [],
  scope = "directory",
  workspaceId,
}: MemberEmailSearchProps) {
  const [query, setQuery] = useState("");
  const { results, selfMatch, notInWorkspace, loading, error } = useMemberSearch(
    query,
    open,
    { scope, workspaceId }
  );
  const visible = results.filter((user) => !excludeIds.includes(user.user_id));

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Search by email
        </label>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by email"
          className="h-11 w-full rounded-full border border-slate-200 px-4 text-sm outline-none focus:border-blue-500"
        />
      </div>
      {loading && <p className="text-sm text-gray-500">Searching...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {selfMatch && (
        <p className="text-sm text-gray-500">You are already a member</p>
      )}
      {notInWorkspace && !loading && !error && (
        <p className="text-sm text-gray-500">
          User is not a member of this workspace. Invite them from the{" "}
          <Link href="/workspace" className="font-medium text-blue-600">
            Workspace
          </Link>{" "}
          page.
        </p>
      )}
      {!loading &&
        query.trim() &&
        visible.length === 0 &&
        !selfMatch &&
        !notInWorkspace &&
        !error && (
          <p className="text-sm text-gray-500">User not found</p>
        )}
      <div className="max-h-56 space-y-2 overflow-y-auto">
        {visible.map((user) => {
          const member = searchUserToMember(user);
          const busy = addingId === user.user_id;
          return (
            <div
              key={user.user_id}
              className="flex w-full items-center gap-3 rounded-xl border px-3 py-2"
            >
              <UserAvatar
                profileLink={false}
                src={user.profile_image}
                userId={user.user_id}
                email={user.email}
                name={user.full_name}
                className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-xs text-white"
              />
              <div className="min-w-0 flex-1 text-left">
                <p className="truncate text-sm font-medium">{user.full_name}</p>
                <p className="truncate text-xs text-gray-500">{user.email}</p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => onAdd(user)}
                className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                {busy ? "Adding..." : "Add"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
