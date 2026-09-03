"use client";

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
  if (count === 2) return "mx-auto w-full max-w-6xl grid-cols-1 md:grid-cols-2";
  if (count <= 4) return "mx-auto w-full max-w-6xl grid-cols-1 sm:grid-cols-2";
  return "mx-auto w-full max-w-7xl grid-cols-1 sm:grid-cols-2 xl:grid-cols-3";
}

function hasLiveVideo(stream: MediaStream | null | undefined) {
  return Boolean(
    stream?.getVideoTracks().some((track) => track.readyState === "live" && track.enabled)
  );
}

export default function ParticipantGrid({
  remotes = [],
  activeParticipants = [],
}: ParticipantGridProps) {
  const { stream, cameraOn } = useMeetingRoom();
  const { user } = useAuth();
  const remoteByUser = new Map(
    remotes.map((peer) => [String(peer.userId), peer])
  );

  return (
    <div className="flex h-full min-h-0 min-w-0 w-full items-center justify-center overflow-auto p-3">
      <div className={`grid w-full gap-3 ${gridClass(activeParticipants.length)}`}>
        {activeParticipants.map((person) => {
          const isLocal = String(person.userId) === String(user?.userId ?? "");
          const peer = remoteByUser.get(String(person.userId));
          const tileStream = isLocal ? stream : peer?.stream ?? null;
          const tileCameraOn = isLocal ? cameraOn : peer?.cameraOn === true;
          return (
            <ParticipantCard
              key={`active-${person.userId}`}
              name={person.name}
              color={getAvatarColor(person.userId, person.email)}
              email={person.email}
              userId={person.userId}
              profileImage={person.profileImage}
              showVideo={tileCameraOn && hasLiveVideo(tileStream)}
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
