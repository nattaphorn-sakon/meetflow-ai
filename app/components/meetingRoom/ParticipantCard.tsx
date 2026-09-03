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
      className={`relative aspect-video min-h-[140px] min-w-[200px] w-full overflow-hidden rounded-xl border bg-[#1a233d] ${
        isSpeaking ? "border-blue-500 ring-1 ring-blue-500" : "border-slate-800"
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
        <div className="absolute inset-0 z-[1] flex items-center justify-center bg-[#1a233d]">
          <UserAvatar
            src={person.profileImage}
            userId={userId}
            email={person.email}
            name={person.name}
            liveIdentity={isLocal}
            className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full text-xl font-bold text-white"
          />
        </div>
      )}
      <div className="absolute bottom-3 left-3 z-[2] text-xs font-medium text-slate-300">
        {person.name}
      </div>
    </div>
  );
}
