"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Meeting } from "@/app/types";
import ParticipantCard from "./ParticipantCard";
import { useMeetingRoom } from "@/app/context/MeetingRoomContext";
import { useAuth } from "@/app/context/AuthContext";
import { getAvatarColor } from "@/app/lib/avatar";
import type { RemoteCallPeer } from "@/app/hooks/useWebRtcMeeting";

type ActiveParticipant = {
  userId: number;
  name: string;
  email?: string;
  profileImage?: string | null;
};

type ParticipantGridProps = {
  meeting: Meeting;
  remotes?: RemoteCallPeer[];
  activeParticipants?: ActiveParticipant[];
};

function gridClass(count: number) {
  if (count <= 1) return "mx-auto w-full max-w-4xl grid-cols-1";
  if (count <= 4) return "mx-auto w-full max-w-6xl grid-cols-2";
  return "mx-auto w-full max-w-7xl grid-cols-2 xl:grid-cols-3";
}

function hasLiveVideo(stream: MediaStream | null | undefined) {
  return Boolean(
    stream
      ?.getVideoTracks()
      .some(
        (track) =>
          track.readyState === "live" && track.enabled && !track.muted
      )
  );
}

function SharedScreen({ stream }: { stream: MediaStream }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
  }, [stream]);
  return (
    <video
      ref={videoRef}
      autoPlay
      muted
      playsInline
      className="h-full w-full rounded-xl bg-slate-100 object-contain dark:bg-[#111827]"
    />
  );
}

export default function ParticipantGrid({
  remotes = [],
  activeParticipants = [],
}: ParticipantGridProps) {
  const { stream, cameraOn, screenStream, screenSharing } = useMeetingRoom();
  const { user } = useAuth();
  const participants = useMemo(() => {
    const byUser = new Map<
      string,
      ActiveParticipant & { peer?: RemoteCallPeer }
    >();
    for (const person of activeParticipants) {
      byUser.set(String(person.userId), person);
    }
    for (const peer of remotes) {
      const key = String(peer.userId);
      const known = byUser.get(key);
      byUser.set(key, {
        userId: peer.userId,
        name: known?.name || peer.fullName || peer.email || "Participant",
        email: known?.email || peer.email,
        profileImage: known?.profileImage ?? peer.profileImage,
        peer,
      });
    }
    if (user?.userId) {
      const key = String(user.userId);
      const known = byUser.get(key);
      byUser.set(key, {
        userId: user.userId,
        name: known?.name || user.fullName || user.email || "You",
        email: known?.email || user.email,
        profileImage: known?.profileImage ?? user.profileImage ?? null,
        peer: known?.peer,
      });
    }
    return [...byUser.values()];
  }, [activeParticipants, remotes, user]);

  const remoteSharer = remotes.find(
    (peer) => peer.screenSharing && peer.stream
  );
  const sharedStream =
    screenSharing && screenStream ? screenStream : remoteSharer?.stream ?? null;

  if (sharedStream) {
    return (
      <div className="flex h-full min-h-0 w-full gap-3 overflow-hidden p-3">
        <div className="min-h-0 min-w-0 flex-1">
          <SharedScreen stream={sharedStream} />
        </div>
        <div className="flex w-32 shrink-0 flex-col gap-2 overflow-y-auto min-[900px]:w-44">
          {participants.map((person) => {
            const isLocal =
              String(person.userId) === String(user?.userId ?? "");
            const peer = person.peer;
            const isSharer = remoteSharer?.userId === person.userId;
            const tileStream = isLocal ? stream : peer?.stream ?? null;
            return (
              <ParticipantCard
                key={`shared-${person.userId}`}
                compact
                name={person.name}
                email={person.email}
                userId={person.userId}
                profileImage={person.profileImage}
                showVideo={
                  !isSharer &&
                  (isLocal
                    ? cameraOn && hasLiveVideo(tileStream)
                    : peer?.cameraOn === true && hasLiveVideo(tileStream))
                }
                stream={tileStream}
                muted={isLocal}
                isLocal={isLocal}
              />
            );
          })}
        </div>
      </div>
    );
  }

  const compactWidth =
    participants.length <= 2
      ? "max-[699px]:max-w-[500px]"
      : "max-[699px]:max-w-[360px]";

  return (
    <div className="flex h-full min-h-0 min-w-0 w-full items-start justify-center overflow-y-auto p-3 min-[700px]:items-center">
      <div
        className={`grid w-full gap-3 ${compactWidth} ${gridClass(participants.length)}`}
      >
        {participants.map((person) => {
          const isLocal = String(person.userId) === String(user?.userId ?? "");
          const peer = person.peer;
          const tileStream = isLocal ? stream : peer?.stream ?? null;
          const showVideo = isLocal
            ? cameraOn && hasLiveVideo(tileStream)
            : peer?.cameraOn === true && hasLiveVideo(tileStream);
          return (
            <ParticipantCard
              key={`active-${person.userId}`}
              name={person.name}
              color={getAvatarColor(person.userId, person.email)}
              email={person.email}
              userId={person.userId}
              profileImage={person.profileImage}
              showVideo={showVideo}
              stream={tileStream}
              muted={isLocal}
              isLocal={isLocal}
            />
          );
        })}
      </div>
    </div>
  );
}
