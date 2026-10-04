"use client";

import { useEffect, useRef, useState } from "react";
import { Radio, MessageSquare, FileText, X } from "lucide-react";
import type { Meeting } from "@/app/types";
import { useApp } from "@/app/context/AppContext";
import UserAvatar from "@/app/components/ui/UserAvatar";
import type { LiveTranscriptLine } from "@/app/hooks/useMeetingTranscription";
import {
  MAX_MEETING_CHAT_LENGTH,
} from "@/app/hooks/useMeetingChat";
import { resolveIanaTimeZone } from "@/app/lib/timezone";
import type { MeetingChatMessageDto } from "@/app/lib/api";

type MeetingSidebarProps = {
  meeting?: Meeting;
  transcripts?: LiveTranscriptLine[];
  transcriptError?: string | null;
  listening?: boolean;
  timezone?: string;
  currentUserId?: number | null;
  chatMessages?: MeetingChatMessageDto[];
  chatLoaded?: boolean;
  chatSending?: boolean;
  chatError?: string | null;
  onSendChat?: (message: string) => Promise<boolean>;
  onClose?: () => void;
};

function formatLineTime(value: string, timeZone = "Asia/Bangkok") {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-US", {
    timeZone: resolveIanaTimeZone(timeZone),
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MeetingSidebar({
  meeting,
  transcripts = [],
  transcriptError,
  listening = false,
  timezone = "Asia/Bangkok",
  currentUserId = null,
  chatMessages = [],
  chatLoaded = false,
  chatSending = false,
  chatError = null,
  onSendChat,
  onClose,
}: MeetingSidebarProps) {
  const { updateMeeting } = useApp();
  const [activeTab, setActiveTab] = useState<"transcript" | "chat" | "notes">(
    "transcript"
  );
  const [chatText, setChatText] = useState("");
  const [unreadChat, setUnreadChat] = useState(0);
  const [notes, setNotes] = useState(meeting?.notes ?? "");
  const [notesError, setNotesError] = useState<string | null>(null);
  const loadedNotesMeetingId = useRef<number | null>(meeting?.id ?? null);
  const transcriptScrollRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const pinTranscriptToBottom = useRef(true);
  const pinChatToBottom = useRef(true);
  const lastSeenChatId = useRef(0);
  const chatPrimed = useRef(false);

  useEffect(() => {
    if (!meeting || loadedNotesMeetingId.current === meeting.id) return;
    loadedNotesMeetingId.current = meeting.id;
    setNotes(meeting.notes ?? "");
    setNotesError(null);
  }, [meeting]);

  useEffect(() => {
    if (!meeting || notes === (meeting.notes ?? "")) return;
    const timer = window.setTimeout(() => {
      setNotesError(null);
      void updateMeeting(meeting.id, { notes }).catch((error: unknown) => {
        setNotesError(
          error instanceof Error ? error.message : "Unable to save meeting notes."
        );
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [meeting, notes, updateMeeting]);

  useEffect(() => {
    const node = transcriptScrollRef.current;
    if (!node || activeTab !== "transcript" || !pinTranscriptToBottom.current) return;
    node.scrollTop = node.scrollHeight;
  }, [transcripts, activeTab]);

  useEffect(() => {
    if (activeTab !== "chat" || !pinChatToBottom.current) return;
    const node = chatScrollRef.current;
    if (!node) return;
    const frame = window.requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeTab, chatMessages]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (!chatLoaded) {
        chatPrimed.current = false;
        lastSeenChatId.current = 0;
        setUnreadChat(0);
        return;
      }
      const latestId = chatMessages.at(-1)?.id ?? 0;
      if (!chatPrimed.current) {
        chatPrimed.current = true;
        lastSeenChatId.current = latestId;
        setUnreadChat(0);
        return;
      }
      if (activeTab === "chat") {
        lastSeenChatId.current = latestId;
        setUnreadChat(0);
        return;
      }
      setUnreadChat(
        chatMessages.filter(
          (item) =>
            item.id > lastSeenChatId.current &&
            item.sender.id !== currentUserId
        ).length
      );
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, chatLoaded, chatMessages, currentUserId]);

  const submitChat = async () => {
    if (!onSendChat || chatSending) return;
    const text = chatText.trim();
    if (!text) return;
    if (text.length > MAX_MEETING_CHAT_LENGTH) return;
    const ok = await onSendChat(chatText);
    if (ok) setChatText("");
  };

  return (
    <aside className="flex h-full w-80 max-w-full shrink-0 flex-col border-l border-slate-200 bg-white text-slate-900 dark:border-slate-800/80 dark:bg-[#0b101b] dark:text-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
        <button
          type="button"
          onClick={() => setActiveTab("transcript")}
          className={`flex items-center gap-1.5 pb-1 transition ${
            activeTab === "transcript"
              ? "border-b-2 border-blue-500 font-semibold text-blue-400"
              : "hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <Radio size={14} />
          <span>Transcript</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("chat")}
          className={`relative flex items-center gap-1.5 pb-1 transition ${
            activeTab === "chat"
              ? "border-b-2 border-blue-500 font-semibold text-blue-400"
              : "hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <MessageSquare size={14} />
          <span>Chat</span>
          {unreadChat > 0 ? (
            <span className="ml-0.5 inline-flex min-w-[16px] items-center justify-center rounded-full bg-blue-500 px-1 text-[10px] font-semibold leading-4 text-white">
              {unreadChat > 9 ? "9+" : unreadChat}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("notes")}
          className={`flex items-center gap-1.5 pb-1 transition ${
            activeTab === "notes"
              ? "border-b-2 border-blue-500 font-semibold text-blue-400"
              : "hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          <FileText size={14} />
          <span>Notes</span>
        </button>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="ml-2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close panel"
          >
            <X size={16} />
          </button>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          className={
            activeTab === "transcript"
              ? "flex min-h-0 flex-1 flex-col overflow-hidden"
              : "hidden"
          }
        >
          <div
            ref={transcriptScrollRef}
            onScroll={(event) => {
              const node = event.currentTarget;
              pinTranscriptToBottom.current =
                node.scrollHeight - node.scrollTop - node.clientHeight < 56;
            }}
            className="flex-1 overflow-y-auto p-4"
          >
            <div className="flex flex-col gap-4">
              {listening ? (
                <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                  Listening
                </p>
              ) : null}
              {transcriptError ? (
                <p className="text-xs text-amber-400">{transcriptError}</p>
              ) : null}
              {transcripts.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {transcripts.map((item) => (
                    <div key={item.key} className="flex gap-2">
                      <UserAvatar
                        profileLink={false}
                        userId={item.userId}
                        src={item.profileImage}
                        name={item.userName}
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-[10px] font-semibold text-white"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            data-no-translate="true"
                            className="text-xs font-semibold text-blue-400"
                          >
                            {item.userName}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {formatLineTime(item.timestamp, timezone)}
                          </span>
                        </div>
                        <p
                          data-no-translate="true"
                          className={`text-xs leading-relaxed ${
                            item.isFinal ? "text-slate-700 dark:text-slate-300" : "text-slate-500 italic"
                          }`}
                        >
                          {item.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
          <div className="min-h-20 shrink-0 bg-white px-4 py-5 dark:bg-[#0b101b]">
            <p className="text-sm text-slate-400">
              <span className="mr-2 font-semibold tracking-wider">...</span>
              Waiting for transcript
            </p>
          </div>
        </div>

        <div
          className={
            activeTab === "chat"
              ? "flex min-h-0 flex-1 flex-col overflow-hidden"
              : "hidden"
          }
        >
          <div
            ref={chatScrollRef}
            onScroll={(event) => {
              const node = event.currentTarget;
              pinChatToBottom.current =
                node.scrollHeight - node.scrollTop - node.clientHeight < 56;
            }}
            className="min-h-0 flex-1 overflow-y-auto p-4"
          >
            {chatMessages.length === 0 ? (
              <p className="text-xs text-slate-500">No messages yet.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {chatMessages.map((item) => {
                  const mine = Boolean(currentUserId && item.sender.id === currentUserId);
                  return (
                    <div
                      key={item.id}
                      className={`flex gap-2 ${mine ? "flex-row-reverse" : ""}`}
                    >
                      <UserAvatar
                        profileLink={false}
                        userId={item.sender.id}
                        src={item.sender.avatar}
                        name={item.sender.name}
                        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full text-[10px] font-semibold text-white"
                      />
                      <div className={`min-w-0 max-w-[85%] ${mine ? "text-right" : ""}`}>
                        <p className="text-xs font-semibold text-blue-400">
                          {item.sender.name}
                        </p>
                        <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          {item.message}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-500">
                          {formatLineTime(item.createdAt, timezone)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <form
            className="border-t border-slate-200 p-3 dark:border-slate-800"
            onSubmit={(event) => {
              event.preventDefault();
              void submitChat();
            }}
          >
            <div className="flex items-end gap-2">
              <textarea
                value={chatText}
                onChange={(event) => setChatText(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    void submitChat();
                  }
                }}
                placeholder="Type a message..."
                rows={1}
                maxLength={MAX_MEETING_CHAT_LENGTH}
                disabled={!onSendChat}
                className="max-h-24 min-h-10 flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!onSendChat || chatSending || !chatText.trim()}
                className="h-10 shrink-0 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
              >
                {chatSending ? "Sending" : "Send"}
              </button>
            </div>
            {chatError ? (
              <p className="mt-2 text-[11px] text-rose-400">{chatError}</p>
            ) : null}
          </form>
        </div>

        <div
          className={
            activeTab === "notes"
              ? "flex min-h-0 flex-1 flex-col overflow-hidden p-4"
              : "hidden"
          }
        >
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Write meeting notes..."
            className="h-full min-h-[240px] w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          />
          {notesError ? (
            <p className="mt-2 text-[11px] text-rose-400">{notesError}</p>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
