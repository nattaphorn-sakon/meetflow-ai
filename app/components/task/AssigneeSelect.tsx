"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import UserAvatar from "@/app/components/ui/UserAvatar";
import type { DirectoryMember } from "@/app/types";
import { toUserId } from "@/lib/user-id";

type AssigneeSelectProps = {
  members: DirectoryMember[];
  value: number | null;
  onChange: (userId: number) => void;
  disabled?: boolean;
  placeholder?: string;
  size?: "sm" | "md";
};

export default function AssigneeSelect({
  members,
  value,
  onChange,
  disabled = false,
  placeholder = "Select assignee",
  size = "sm",
}: AssigneeSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = members.find((member) => toUserId(member.userId) === value);
  const compact = size === "sm";

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-left text-slate-800 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60 ${
          compact ? "py-2.5 text-xs" : "h-11 py-0 text-sm"
        }`}
      >
        {selected ? (
          <>
            <UserAvatar
              profileLink={false}
              userId={selected.userId}
              src={selected.profileImage}
              name={selected.name}
              email={selected.email}
              initials={selected.initials}
              className={`flex items-center justify-center overflow-hidden rounded-full font-bold text-white ${
                compact
                  ? "h-6 w-6 text-[10px]"
                  : "h-7 w-7 text-[11px]"
              }`}
            />
            <span className="min-w-0 flex-1 truncate font-medium">
              {selected.name}
            </span>
          </>
        ) : (
          <span className="flex-1 text-slate-400">{placeholder}</span>
        )}
        <ChevronDown size={14} className="shrink-0 text-slate-400" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1 shadow-lg">
          {members.length === 0 ? (
            <p
              className={`px-3 py-2 text-slate-500 ${compact ? "text-xs" : "text-sm"}`}
            >
              No members available.
            </p>
          ) : (
            members.map((member) => {
              const userId = toUserId(member.userId);
              if (!userId) return null;
              const active = userId === value;
              return (
                <button
                  key={userId}
                  type="button"
                  onClick={() => {
                    onChange(userId);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                    active ? "bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  <UserAvatar
                    profileLink={false}
                    userId={member.userId}
                    src={member.profileImage}
                    name={member.name}
                    email={member.email}
                    initials={member.initials}
                    className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-[10px] font-bold text-white"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate font-semibold text-slate-800 ${
                        compact ? "text-xs" : "text-sm"
                      }`}
                    >
                      {member.name}
                    </p>
                    <p
                      className={`truncate text-slate-500 ${
                        compact ? "text-[11px]" : "text-[13px]"
                      }`}
                    >
                      {member.email}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
