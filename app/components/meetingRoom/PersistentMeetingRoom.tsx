"use client";

import { useEffect } from "react";
import { Maximize2, Video, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { useActiveMeeting } from "@/app/context/ActiveMeetingContext";

export default function PersistentMeetingRoom() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    activeMeetingId,
    closeActiveMeeting,
  } = useActiveMeeting();
  const roomPath = activeMeetingId
    ? `/meetings/${activeMeetingId}/room`
    : "";
  const full = Boolean(roomPath && pathname === roomPath);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as {
        type?: string;
        meetingId?: string;
      } | null;
      if (
        data?.type === "meetflow-meeting-ended" &&
        data.meetingId === activeMeetingId
      ) {
        closeActiveMeeting();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [activeMeetingId, closeActiveMeeting]);

  if (!activeMeetingId) return null;

  return (
    <section
      className={
        full
          ? "fixed inset-0 z-40 flex flex-col overflow-hidden bg-white dark:bg-[#0b101b] lg:left-64 lg:right-0 lg:top-0 lg:bottom-0"
          : "fixed bottom-3 right-3 z-40 flex h-[min(420px,70vh)] max-h-[calc(100vh-2rem)] w-[min(560px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.3)] dark:border-slate-700 dark:bg-[#0b101b] sm:bottom-5 sm:right-5"
      }
      aria-label="Active meeting"
    >
      {!full ? (
        <header
          key="meeting-popup-header"
          className="flex h-11 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <Video size={16} className="text-blue-400" />
          <span className="text-sm font-semibold">Active meeting</span>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => router.push(roomPath)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Return to meeting"
              title="Return to meeting"
            >
              <Maximize2 size={16} />
            </button>
            <button
              type="button"
              onClick={closeActiveMeeting}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Close meeting"
              title="Close meeting"
            >
              <X size={17} />
            </button>
          </div>
        </header>
      ) : null}
      <iframe
        key="meeting-room-frame"
        src={`${roomPath}?embedded=1`}
        title="Active meeting room"
        allow="camera; microphone; fullscreen; autoplay"
        scrolling="no"
        className="min-h-0 w-full flex-1 border-0 bg-[#0b101b]"
      />
    </section>
  );
}

