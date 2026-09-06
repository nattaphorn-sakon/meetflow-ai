"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Send } from "lucide-react";

import UserAvatar from "@/app/components/ui/UserAvatar";
import { activeMention } from "@/lib/comment-mentions";
import { toUserId } from "@/lib/user-id";
import type { DirectoryMember } from "@/app/types";

type CommentComposerProps = {
  members: DirectoryMember[];
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

export default function CommentComposer({
  members,
  value,
  disabled = false,
  onChange,
  onSubmit,
}: CommentComposerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [cursor, setCursor] = useState(0);
  const [highlight, setHighlight] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const mention = dismissed ? null : activeMention(value, cursor);
  const matches = useMemo(() => {
    if (!mention) return [];
    const query = mention.query.trim().toLowerCase();
    return members.filter((member) => {
      if (!toUserId(member.userId)) return false;
      if (!query) return true;
      return (
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query)
      );
    });
  }, [members, mention]);

  const open = Boolean(mention);
  const canPick = matches.length > 0;

  useEffect(() => {
    setHighlight(0);
  }, [mention?.query, mention?.start]);

  useEffect(() => {
    setDismissed(false);
  }, [value]);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setDismissed(true);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  function insertMember(member: DirectoryMember) {
    const userId = toUserId(member.userId);
    if (!userId || !mention) return;
    const before = value.slice(0, mention.start);
    const after = value.slice(Math.max(cursor, mention.start));
    const inserted = `@${member.name} `;
    const next = `${before}${inserted}${after.replace(/^\s*/, "")}`;
    onChange(next);
    const nextCursor = before.length + inserted.length;
    setCursor(nextCursor);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(nextCursor, nextCursor);
    });
  }

  return (
    <div ref={rootRef} className="relative flex-1">
      {open ? (
        <div className="absolute bottom-full z-50 mb-2 max-h-56 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1 shadow-lg">
          {matches.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-500">No members found.</p>
          ) : (
            matches.map((member, index) => {
            const userId = toUserId(member.userId);
            if (!userId) return null;
            return (
              <button
                key={userId}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => insertMember(member)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                  index === highlight ? "bg-blue-50" : "hover:bg-slate-50"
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
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {member.name}
                  </p>
                  <p className="truncate text-[13px] text-slate-500">
                    {member.email}
                  </p>
                </div>
              </button>
            );
          })
          )}
        </div>
      ) : null}
      <input
        ref={inputRef}
        type="text"
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.value);
          setCursor(event.target.selectionStart ?? event.target.value.length);
        }}
        onClick={(event) => {
          setCursor(event.currentTarget.selectionStart ?? value.length);
        }}
        onKeyUp={(event) => {
          setCursor(event.currentTarget.selectionStart ?? value.length);
        }}
        onKeyDown={(event) => {
          if (canPick && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            setHighlight((current) => {
              if (event.key === "ArrowDown") {
                return (current + 1) % matches.length;
              }
              return (current - 1 + matches.length) % matches.length;
            });
            return;
          }
          if (canPick && (event.key === "Enter" || event.key === "Tab")) {
            event.preventDefault();
            const member = matches[highlight] ?? matches[0];
            if (member) insertMember(member);
            return;
          }
          if (open && event.key === "Escape") {
            event.preventDefault();
            setDismissed(true);
            return;
          }
          if (event.key === "Enter") {
            event.preventDefault();
            onSubmit();
          }
        }}
        placeholder="Add a comment... Use @ to mention"
        className="h-11 w-full rounded-full border border-slate-200 bg-white py-2.5 pl-4 pr-12 text-sm text-slate-800 outline-none transition focus:border-blue-500"
      />
      <button
        type="button"
        disabled={disabled}
        onClick={onSubmit}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-blue-600 p-2 text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        <Send size={14} />
      </button>
    </div>
  );
}
