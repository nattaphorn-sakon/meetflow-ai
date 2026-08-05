"use client";

import { useState } from "react";
import { Radio, MessageSquare, FileText, Activity } from "lucide-react";

// ข้อมูลจำลอง Transcript ตามรูปตัวอย่าง
const transcriptData = [
  {
    id: 1,
    name: "Sarah Johnson",
    time: "0:12",
    text: "Let's kick off by reviewing the Q4 product roadmap goals.",
  },
  {
    id: 2,
    name: "Mike Chen",
    time: "0:45",
    text: "The engineering team has completed 65% of the planned features. We're slightly behind on mobile.",
  },
  {
    id: 3,
    name: "Emma Wilson",
    time: "1:23",
    text: "The design specs for the new navigation are finalized and ready for dev handoff.",
  },
  {
    id: 4,
    name: "Sarah Johnson",
    time: "2:01",
    text: "Great. What's the blocker on mobile, Mike?",
  },
  {
    id: 5,
    name: "Mike Chen",
    time: "2:15",
    text: "We need one more review of the authentication flow before we can proceed with testing.",
  },
  {
    id: 6,
    name: "Priya Patel",
    time: "2:44",
    text: "I can handle the auth review this week. I'll set up a separate session.",
  },
  {
    id: 7,
    name: "Sarah Johnson",
    time: "3:10",
    text: "Perfect. Let's also make sure we align on the release timeline with marketing.",
  },
];

export default function MeetingSidebar() {
  const [activeTab, setActiveTab] = useState<"transcript" | "chat" | "notes">(
    "transcript"
  );

  return (
    <aside className="flex h-full w-80 flex-col border-l border-slate-800/80 bg-[#0b101b] text-white">
      {/* 1. Header Navigation Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3 text-xs text-slate-400">
        <button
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

      {/* 2. Content Section */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "transcript" && (
          <div className="flex flex-col gap-4">
            {/* Live Status Badge */}
            <div className="flex items-center gap-2 rounded-lg bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400 border border-blue-500/20">
              <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
              <span>Live transcription active</span>
            </div>

            {/* Transcript Messages List */}
            <div className="flex flex-col gap-3">
              {transcriptData.map((item) => (
                <div key={item.id} className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-blue-400">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>

            {/* Bottom Indicator */}
            <div className="flex items-center gap-2 pt-2 text-xs text-slate-500">
              <Activity size={14} className="animate-pulse text-blue-400" />
              <span className="text-[11px] italic">Transcribing...</span>
            </div>
          </div>
        )}

        {activeTab === "chat" && (
          <div className="flex h-full items-center justify-center text-xs text-slate-500">
            Chat feature available soon
          </div>
        )}

        {activeTab === "notes" && (
          <div className="flex h-full items-center justify-center text-xs text-slate-500">
            Notes feature available soon
          </div>
        )}
      </div>
    </aside>
  );
}
