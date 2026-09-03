"use client";

import { useState } from "react";
import { Radio, MessageSquare, FileText } from "lucide-react";
import type { Meeting } from "@/app/types";
import { useApp } from "@/app/context/AppContext";
import { createId } from "@/app/lib/ids";

type MeetingSidebarProps = {
  meeting?: Meeting;
};

export default function MeetingSidebar({ meeting }: MeetingSidebarProps) {
  const { updateMeeting, profile } = useApp();
  const [activeTab, setActiveTab] = useState<"transcript" | "chat" | "notes">(
    "transcript"
  );
  const [chatText, setChatText] = useState("");
  const [notes, setNotes] = useState(meeting?.notes ?? "");
  const transcript = meeting?.transcript ?? [];
  const chat = meeting?.chat ?? [];

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-800/80 bg-[#0b101b] text-white">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3 text-xs text-slate-400">
        <button
          type="button"
          onClick={() => setActiveTab("transcript")}
          className={`flex items-center gap-1.5 pb-1 transition ${
            activeTab === "transcript"
              ? "border-b-2 border-blue-500 font-semibold text-blue-400"
              : "hover:text-slate-200"
          }`}
        >
          <Radio size={14} />
          <span>Transcript</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("chat")}
          className={`flex items-center gap-1.5 pb-1 transition ${
            activeTab === "chat"
              ? "border-b-2 border-blue-500 font-semibold text-blue-400"
              : "hover:text-slate-200"
          }`}
        >
          <MessageSquare size={14} />
          <span>Chat</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("notes")}
          className={`flex items-center gap-1.5 pb-1 transition ${
            activeTab === "notes"
              ? "border-b-2 border-blue-500 font-semibold text-blue-400"
              : "hover:text-slate-200"
          }`}
        >
          <FileText size={14} />
          <span>Notes</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === "transcript" && (
            <div className="flex flex-col gap-4">
              {transcript.length === 0 ? (
                <p className="text-xs text-slate-500">No transcript yet</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {transcript.map((item) => (
                    <div key={item.id} className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-blue-400">
                          {item.name}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {item.time}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "chat" && (
            <div className="flex flex-col gap-3">
              {chat.length === 0 && (
                <p className="text-xs text-slate-500">No messages yet.</p>
              )}
              {chat.map((message) => (
                <div key={message.id}>
                  <p className="text-xs font-semibold text-blue-400">
                    {message.author}
                  </p>
                  <p className="text-xs text-slate-300">{message.text}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "notes" && (
            <textarea
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                if (meeting) updateMeeting(meeting.id, { notes: event.target.value });
              }}
              placeholder="Write meeting notes..."
              className="h-full min-h-[240px] w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs text-slate-200 outline-none"
            />
          )}
        </div>

        {activeTab === "chat" && meeting && (
          <form
            className="border-t border-slate-800 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!chatText.trim()) return;
              updateMeeting(meeting.id, {
                chat: [
                  ...(meeting.chat ?? []),
                  {
                    id: createId("chat"),
                    author: `${profile.firstName} ${profile.lastName}`.trim(),
                    text: chatText.trim(),
                    time: "now",
                  },
                ],
              });
              setChatText("");
            }}
          >
            <input
              value={chatText}
              onChange={(event) => setChatText(event.target.value)}
              placeholder="Send a message..."
              className="h-10 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs text-white outline-none"
            />
          </form>
        )}
      </div>
    </aside>
  );
}
