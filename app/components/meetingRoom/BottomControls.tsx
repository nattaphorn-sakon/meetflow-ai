"use client";

import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  FileText,
  PhoneOff,
} from "lucide-react";
import { useMeetingRoom } from "@/app/context/MeetingRoomContext";

type BottomControlsProps = {
  onEnd?: () => void;
  ending?: boolean;
  onLeaveCall?: () => void;
  extraError?: string | null;
};

export default function BottomControls({ onEnd, ending, onLeaveCall, extraError }: BottomControlsProps) {
  const {
    micOn,
    cameraOn,
    screenSharing,
    mediaError,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    stopAll,
  } = useMeetingRoom();
  const error = extraError || mediaError;

  return (
    <div className="flex flex-col items-center justify-center gap-2 bg-transparent py-4">
      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => void toggleMic()}
          className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
            micOn
              ? "bg-[#1e293b] text-white hover:bg-[#334155]"
              : "bg-red-500/20 text-red-500 hover:bg-red-500/30"
          }`}
        >
          {micOn ? <Mic size={20} /> : <MicOff size={20} />}
        </button>
        <button
          type="button"
          onClick={() => void toggleCamera()}
          className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
            cameraOn
              ? "bg-[#1e293b] text-white hover:bg-[#334155]"
              : "bg-red-500/20 text-red-500 hover:bg-red-500/30"
          }`}
        >
          {cameraOn ? <Video size={20} /> : <VideoOff size={20} />}
        </button>
        <button
          type="button"
          disabled={ending}
          onClick={() => {
            if (onEnd) {
              onEnd();
              return;
            }
            onLeaveCall?.();
            stopAll();
          }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700"
        >
          <PhoneOff size={20} />
        </button>
        <button
          type="button"
          onClick={() => void toggleScreenShare()}
          className={`flex h-12 w-12 items-center justify-center rounded-full text-white transition ${
            screenSharing
              ? "bg-emerald-600 hover:bg-emerald-700"
              : "bg-[#1e293b] hover:bg-[#334155]"
          }`}
          aria-label={screenSharing ? "Stop sharing screen" : "Share screen"}
        >
          <MonitorUp size={20} />
        </button>
        <button
          type="button"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2563eb] text-white transition hover:bg-blue-600"
        >
          <FileText size={20} />
        </button>
      </div>
    </div>
  );
}
