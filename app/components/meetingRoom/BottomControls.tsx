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
  onNotes?: () => void;
  notesOpen?: boolean;
  hideNotesOnWide?: boolean;
};

export default function BottomControls({
  onEnd,
  ending,
  onLeaveCall,
  extraError,
  onNotes,
  notesOpen = false,
  hideNotesOnWide = false,
}: BottomControlsProps) {
  const {
    micOn,
    cameraOn,
    screenSharing,
    mediaStatus,
    mediaError,
    startLocalMedia,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    stopAll,
  } = useMeetingRoom();
  const error = extraError || mediaError;
  const needsMediaEnable =
    !micOn &&
    !cameraOn &&
    (mediaStatus === "idle" ||
      mediaStatus === "requesting" ||
      mediaStatus === "denied" ||
      mediaStatus === "unsupported");

  return (
    <div className="flex flex-col items-center justify-center gap-2 bg-transparent px-3 py-4">
      {needsMediaEnable ? (
        <button
          type="button"
          onClick={() => void startLocalMedia()}
          disabled={mediaStatus === "requesting"}
          className="mb-1 min-h-11 w-full max-w-xs rounded-full bg-[#3B5BFF] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#244BFF] disabled:opacity-60"
        >
          {mediaStatus === "requesting"
            ? "Requesting camera & mic..."
            : "Enable camera & microphone"}
        </button>
      ) : null}
      {error && (
        <p className="max-w-sm text-center text-xs text-red-400">{error}</p>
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
          aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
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
          aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}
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
          aria-label="Leave call"
        >
          <PhoneOff size={20} />
        </button>
        <button
          type="button"
          onClick={() => void toggleScreenShare()}
          className={`hidden h-12 w-12 items-center justify-center rounded-full text-white transition sm:flex ${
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
          onClick={onNotes}
          className={`flex h-12 w-12 items-center justify-center rounded-full text-white transition hover:bg-blue-600 ${
            notesOpen ? "bg-blue-700" : "bg-[#2563eb]"
          } ${hideNotesOnWide ? "min-[700px]:hidden" : ""}`}
          aria-label={notesOpen ? "Close notes" : "Notes"}
        >
          <FileText size={20} />
        </button>
      </div>
    </div>
  );
}
