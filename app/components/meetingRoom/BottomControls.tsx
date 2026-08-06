"use client";

import { useState } from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MessageSquare,
  FileText,
  PhoneOff,
} from "lucide-react";

export default function BottomControls() {
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);

  return (
    <div className="flex items-center justify-center gap-3 py-4 bg-transparent">
      {/* Mic */}
      <button
        onClick={() => setMic(!mic)}
        className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
          mic
            ? "bg-[#1e293b] text-white hover:bg-[#334155]"
            : "bg-red-500/20 text-red-500 hover:bg-red-500/30"
        }`}
      >
        {mic ? <Mic size={20} /> : <MicOff size={20} />}
      </button>

      {/* Camera */}
      <button
        onClick={() => setCamera(!camera)}
        className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
          camera
            ? "bg-[#1e293b] text-white hover:bg-[#334155]"
            : "bg-red-500/20 text-red-500 hover:bg-red-500/30"
        }`}
      >
        {camera ? <Video size={20} /> : <VideoOff size={20} />}
      </button>

      {/* Leave Button */}
      <button className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700">
        <PhoneOff size={20} />
      </button>

      {/* Share Screen */}
      <button className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1e293b] text-white transition hover:bg-[#334155]">
        <MonitorUp size={20} />
      </button>

      {/* Chat / Notes */}
      <button className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2563eb] text-white transition hover:bg-blue-600">
        <FileText size={20} />
      </button>
    </div>
  );
}
