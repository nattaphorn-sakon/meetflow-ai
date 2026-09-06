"use client";

import { useEffect, useRef, type RefObject } from "react";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { useLivePerson } from "@/app/hooks/useLivePerson";

type ParticipantCardProps = {
  name: string;
  color?: string;
  email?: string;
  userId?: number;
  profileImage?: string | null;
  isSpeaking?: boolean;
  videoRef?: RefObject<HTMLVideoElement | null>;
  showVideo?: boolean;
  stream?: MediaStream | null;
  muted?: boolean;
  isLocal?: boolean;
  compact?: boolean;
};

export default function ParticipantCard({
  name,
  email,
  userId,
  profileImage,
  isSpeaking = false,
  videoRef,
  showVideo = false,
  stream = null,
  muted = true,
  isLocal = false,
  compact = false,
}: ParticipantCardProps) {
  const live = useLivePerson({
    userId,
    name,
    email,
    profileImage,
  });
  const person = isLocal
    ? live
    : {
        name,
        email: email ?? "",
        profileImage: profileImage ?? null,
      };
  const innerRef = useRef<HTMLVideoElement | null>(null);
  const activeRef = videoRef ?? innerRef;

  useEffect(() => {
    const node = activeRef.current;
    if (!node) return;
    node.srcObject = stream ?? null;
  }, [activeRef, stream]);

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-xl border bg-slate-100 dark:bg-[#1a233d] ${
        compact
          ? "min-h-[80px] min-w-0"
          : "min-h-[100px] min-w-0 min-[700px]:min-h-[140px]"
      } ${
        isSpeaking ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-200 dark:border-slate-800"
      }`}
    >
      {isSpeaking && (
        <span className="absolute right-3 top-3 z-10 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-medium text-white">
          Speaking
        </span>
      )}
      {stream ? (
        <video
          ref={activeRef}
          autoPlay
          muted={muted}
          playsInline
          className={`absolute inset-0 h-full w-full object-cover ${
            showVideo ? "z-[1] opacity-100" : "pointer-events-none opacity-0"
          }`}
        />
      ) : null}
      {!showVideo && (
        <div
          className="absolute inset-0 z-[1] flex items-center justify-center bg-slate-100 pb-7 dark:bg-[#1a233d]"
        >
          <UserAvatar
            profileLink={false}
            src={person.profileImage}
            userId={userId}
            email={person.email}
            name={person.name}
            liveIdentity={isLocal}
            className={`flex items-center justify-center overflow-hidden rounded-full font-bold text-white ${
              compact ? "h-10 w-10 text-sm" : "h-16 w-16 text-xl"
            }`}
          />
        </div>
      )}
      <div
        data-no-translate="true"
        className={`absolute bottom-0 left-0 right-0 z-[2] truncate bg-white/85 px-2 py-1.5 text-left font-medium text-slate-800 backdrop-blur-sm dark:bg-slate-900/85 dark:text-slate-200 ${
          compact ? "text-[10px]" : "text-xs"
        }`}
      >
        {person.name}
      </div>
    </div>
  );
}
