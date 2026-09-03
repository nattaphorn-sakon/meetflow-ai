"use client";

import type { SyntheticEvent } from "react";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { useRealtime } from "@/app/context/RealtimeContext";
import type { NotificationItem } from "@/app/types";
import { formatRelativeTime } from "@/app/lib/time";
import {
  isMeetingInvitationNotification,
  isPendingWorkspaceInvitation,
  meetingIdFromNotification,
} from "@/app/lib/notification-actions";
import { Bell, CheckSquare, Clock, User, Users, UserPlus, Video } from "lucide-react";

type BusyKind = "accept" | "decline" | null;

type NotificationCardProps = {
  item: NotificationItem;
  busyKind: BusyKind;
  onActivate: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onJoin?: () => void;
};

function renderIcon(type: NotificationItem["type"]) {
  switch (type) {
    case "meeting":
      return <UserPlus size={16} color="#8b5cf6" />;
    case "task":
      return <CheckSquare size={16} color="#eab308" />;
    case "clock":
      return <Clock size={16} color="#a16207" />;
    case "workspace":
      return <Users size={16} color="#8b5cf6" />;
    case "recap":
      return <Video size={16} color="#3b82f6" />;
    default:
      return <Bell size={16} color="#f97316" />;
  }
}

export default function NotificationCard({
  item,
  busyKind,
  onActivate,
  onAccept,
  onDecline,
  onJoin,
}: NotificationCardProps) {
  const { activeParticipantCount } = useRealtime();
  const pending = isPendingWorkspaceInvitation(item) && Boolean(item.invitationId);
  const meetingId = item.meetingId ?? meetingIdFromNotification(item);
  const liveCount = meetingId ? activeParticipantCount(meetingId) : 0;
  const showLiveJoin =
    !pending &&
    isMeetingInvitationNotification(item) &&
    Boolean(meetingId) &&
    liveCount > 0;
  const busy = Boolean(busyKind);

  const stop = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onActivate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onActivate();
        }
      }}
      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
        item.isUnread
          ? "border-indigo-200 bg-[#f4f7ff] hover:bg-[#eef2ff]"
          : "border-gray-200 bg-white hover:bg-gray-50"
      }`}
    >
      {item.actorUserId ? (
        <UserAvatar
          userId={item.actorUserId}
          src={item.actorImage}
          name={item.actorName}
          className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold text-white"
        />
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100">
          {renderIcon(item.type)}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <p className="text-sm font-semibold leading-5 text-gray-900">
            {item.title}
          </p>
          {item.isUnread ? (
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
          ) : null}
        </div>
        <p className="mt-1 text-xs text-gray-400">
          {item.time ? formatRelativeTime(item.time) : ""}
        </p>
      </div>

      {showLiveJoin ? (
        <div
          className="ml-auto flex shrink-0 flex-col items-end"
          onClick={stop}
          onMouseDown={stop}
        >
          <button
            type="button"
            onClick={(event) => {
              stop(event);
              onJoin?.();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-blue-500 bg-white px-2.5 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50"
          >
            <span className="inline-flex items-center gap-0.5 rounded-full bg-green-100 px-1.5 py-0.5 text-xs font-semibold text-green-700">
              <User size={12} strokeWidth={2.4} />
              {liveCount}
            </span>
            Join
          </button>
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold leading-4 text-green-700">
            LIVE
            <span className="h-1 w-1 rounded-full bg-green-600" />
            {liveCount} in the room
          </span>
        </div>
      ) : null}

      {pending ? (
        <div
          className="ml-auto flex shrink-0 items-center justify-end gap-2"
          onClick={stop}
          onMouseDown={stop}
        >
          <button
            type="button"
            disabled={busy}
            onClick={(event) => {
              stop(event);
              onDecline();
            }}
            className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm font-semibold text-gray-700 disabled:opacity-60"
          >
            {busyKind === "decline" ? "Declining..." : "Decline"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={(event) => {
              stop(event);
              onAccept();
            }}
            className="rounded-full bg-[#3b52f6] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busyKind === "accept" ? "Accepting..." : "Accept"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
