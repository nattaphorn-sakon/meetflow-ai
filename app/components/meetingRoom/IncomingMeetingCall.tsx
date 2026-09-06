"use client";

import { Phone, PhoneOff } from "lucide-react";

import UserAvatar from "@/app/components/ui/UserAvatar";
import type { IncomingCallDto } from "@/app/lib/api";

type IncomingMeetingCallProps = {
  call: IncomingCallDto;
  busy: "join" | "decline" | null;
  onJoin: () => void;
  onDecline: () => void;
};

export default function IncomingMeetingCall({
  call,
  busy,
  onJoin,
  onDecline,
}: IncomingMeetingCallProps) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Incoming call for ${call.meeting_title}`}
        className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#111827] p-7 text-center text-white shadow-2xl"
      >
        <UserAvatar
          profileLink={false}
          src={call.caller.profile_image}
          userId={call.caller.user_id}
          name={call.caller.full_name}
          className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full text-2xl font-semibold text-white"
        />
        <p className="mt-5 text-sm font-medium text-blue-300">
          Incoming meeting call
        </p>
        <h2 className="mt-1 text-2xl font-semibold">{call.meeting_title}</h2>
        <p className="mt-2 text-sm text-slate-400">
          {call.caller.full_name} · {call.workspace_name}
        </p>
        <div className="mt-7 flex items-center justify-center gap-8">
          <button
            type="button"
            disabled={busy !== null}
            onClick={onDecline}
            className="flex flex-col items-center gap-2 text-sm text-slate-300 disabled:opacity-50"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white">
              <PhoneOff size={23} />
            </span>
            {busy === "decline" ? "Declining..." : "Decline"}
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={onJoin}
            className="flex flex-col items-center gap-2 text-sm text-slate-300 disabled:opacity-50"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Phone size={23} />
            </span>
            {busy === "join" ? "Joining..." : "Join"}
          </button>
        </div>
      </div>
    </div>
  );
}
