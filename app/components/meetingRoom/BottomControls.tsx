"use client";

import { useState } from "react";

import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  PhoneOff,
  MessageSquare,
  FileText,
} from "lucide-react";

export default function BottomControls() {
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);

  return (
    <div className="flex items-center justify-center gap-4 rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">

      {/* Mic */}
      <button
        onClick={() => setMic(!mic)}
        className={`flex h-14 w-14 items-center justify-center rounded-full transition ${
          mic
            ? "bg-gray-100 hover:bg-gray-200"
            : "bg-red-100 text-red-600"
        }`}
      >
        {mic ? <Mic size={22} /> : <MicOff size={22} />}
      </button>

      {/* Camera */}
      <button
        onClick={() => setCamera(!camera)}
        className={`flex h-14 w-14 items-center justify-center rounded-full transition ${
          camera
            ? "bg-gray-100 hover:bg-gray-200"
            : "bg-red-100 text-red-600"
        }`}
      >
        {camera ? (
          <Video size={22} />
        ) : (
          <VideoOff size={22} />
        )}
      </button>

      {/* Share Screen */}
      <button className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 transition hover:bg-gray-200">
        <MonitorUp size={22} />
      </button>

      {/* Chat */}
      <button className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 transition hover:bg-gray-200">
        <MessageSquare size={22} />
      </button>

      {/* Notes */}
      <button className="flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 transition hover:bg-gray-200">
        <FileText size={22} />
      </button>

      {/* Leave */}
      <button className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700">
        <PhoneOff size={22} />
      </button>

    </div>
  );
}