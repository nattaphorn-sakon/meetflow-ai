"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import MeetingHeader from "@/app/components/meetingRoom/MeetingHeader";
import ParticipantGrid from "@/app/components/meetingRoom/ParticipantGrid";
import BottomControls from "@/app/components/meetingRoom/BottomControls";
import MeetingSidebar from "@/app/components/meetingRoom/MeetingSidebar";
import { MeetingRoomProvider, useMeetingRoom } from "@/app/context/MeetingRoomContext";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { parseRouteId } from "@/app/lib/ids";
import { useMeetingById } from "@/app/hooks/useMeetingById";
import { useWebRtcMeeting } from "@/app/hooks/useWebRtcMeeting";
import { useAuth } from "@/app/context/AuthContext";
import { useRealtime } from "@/app/context/RealtimeContext";
import { api } from "@/app/lib/api";
import { mapMeeting } from "@/app/lib/map-meeting";
import { meetingUiStatusFromRaw, preferMeetingStatus } from "@/app/lib/meeting-status";
import type { MeetingStatus } from "@/app/types";

type ActiveParticipant = {
  userId: number;
  name: string;
  email: string;
  profileImage: string | null;
};

function asRoomId(value: unknown): string {
  const id = Number(String(value ?? "").trim());
  return Number.isInteger(id) && id > 0 ? String(id) : "";
}

function uniqueActiveParticipants(people: ActiveParticipant[]): ActiveParticipant[] {
  const seen = new Set<number>();
  const next: ActiveParticipant[] = [];
  for (const person of people) {
    if (!person.userId || seen.has(person.userId)) continue;
    seen.add(person.userId);
    next.push(person);
  }
  return next;
}

function MeetingRoomInner() {
  const params = useParams<{ id: string | string[] }>();
  const router = useRouter();
  const routeMeetingId = asRoomId(parseRouteId(params.id));
  const { meeting, loading, missing } = useMeetingById(params.id);
  const { updateMeeting, addMeeting } = useApp();
  const { user } = useAuth();
  const { joinMeetingPresence, leaveMeetingPresence, socketConnected, socketId, liveRoomSync } =
    useRealtime();
  const { showToast } = useToast();
  const { stream, cameraOn, micOn, stopAll } = useMeetingRoom();
  const [ending, setEnding] = useState(false);
  const [roomStatus, setRoomStatus] = useState<MeetingStatus>(
    meeting?.status ?? "Upcoming"
  );
  const [activeParticipants, setActiveParticipants] = useState<ActiveParticipant[]>([]);
  const roomId = routeMeetingId || asRoomId(meeting?.id);
  const meetingRef = useRef(meeting);
  meetingRef.current = meeting;
  const { remotes, callError, leaveCall } = useWebRtcMeeting(
    user && roomId ? roomId : null,
    stream,
    { cameraOn, micOn },
    {
      userId: user?.userId,
      name: user?.fullName || user?.email,
      email: user?.email,
    }
  );

  const refreshActiveParticipants = useCallback(async () => {
    if (!roomId) return;
    const data = await api.activeParticipants(roomId);
    if (!data.ok || !data.data) return;
    setActiveParticipants(
      uniqueActiveParticipants(
        data.data.map((row) => ({
          userId: Number(row.user_id),
          name: row.full_name,
          email: row.email,
          profileImage: row.profile_image,
        }))
      )
    );
    const live = await api.liveMeetingRoom(roomId);
    if (live.ok && live.data) {
      setRoomStatus(meetingUiStatusFromRaw(live.data.status));
    }
  }, [roomId]);

  useEffect(() => {
    if (!meeting?.status) return;
    setRoomStatus((current) =>
      meetingUiStatusFromRaw(preferMeetingStatus(current, meeting.status))
    );
  }, [meeting?.status]);

  useEffect(() => {
    if (!roomId || !user) return;
    let cancelled = false;

    const join = async () => {
      const result = await api.joinMeetingRoom(roomId);
      if (cancelled) return;
      if (result.ok && result.data) {
        const status = meetingUiStatusFromRaw(result.data.status);
        setRoomStatus(status);
        const rows = result.data.activeParticipants ?? result.data.participants ?? [];
        setActiveParticipants(
          uniqueActiveParticipants(
            rows.map((row) => ({
              userId: Number(row.user_id),
              name: row.full_name,
              email: row.email,
              profileImage: row.profile_image,
            }))
          )
        );
        const current = meetingRef.current;
        if (current) addMeeting({ ...current, status });
        const latest = await api.meeting(Number(roomId));
        if (!cancelled && latest.ok && latest.data && current) {
          addMeeting({
            ...mapMeeting(latest.data, current.project),
            status: meetingUiStatusFromRaw(
              preferMeetingStatus(status, latest.data.status)
            ),
          });
        }
      }
      if (!cancelled) await refreshActiveParticipants();
    };

    void join();
    return () => {
      cancelled = true;
    };
  }, [addMeeting, refreshActiveParticipants, roomId, user]);

  useEffect(() => {
    if (!roomId || !user) return;
    void refreshActiveParticipants();
  }, [liveRoomSync, refreshActiveParticipants, roomId, socketConnected, user]);

  useEffect(() => {
    const presenceMeetingId = roomId;
    if (!presenceMeetingId || !user) return;
    console.log("[LOCAL USER]", {
      id: String(user.userId),
      name: user.fullName || `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
    });
    console.log("[ROOM USER]", {
      meetingId: String(presenceMeetingId),
      userId: user.userId,
      userName: user.fullName,
      socketId,
    });
    joinMeetingPresence(presenceMeetingId);
    const onHide = () => leaveMeetingPresence(presenceMeetingId);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("beforeunload", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("beforeunload", onHide);
    };
  }, [
    roomId,
    user,
    socketConnected,
    socketId,
    joinMeetingPresence,
    leaveMeetingPresence,
  ]);

  useEffect(() => {
    for (const remote of remotes) {
      console.log("[REMOTE USER RECEIVED]", {
        id: String(remote.userId),
        name: remote.fullName,
        email: remote.email,
        socketId: remote.socketId,
      });
    }
  }, [remotes]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0b101b] text-white">
        Loading meeting...
      </div>
    );
  }

  if (missing || !meeting) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0b101b] text-white">
        Meeting not found
      </div>
    );
  }

  const liveMeeting = { ...meeting, status: roomStatus };

  const handleEnd = () => {
    setEnding(true);
    leaveCall();
    stopAll();
    leaveMeetingPresence(roomId);
    void api.leaveMeetingCall(meeting.id);
    const isHost = Boolean(user && meeting.createdBy && user.userId === meeting.createdBy);
    if (isHost) {
      void api.cancelMeetingCall(meeting.id);
      void updateMeeting(meeting.id, { status: "Past" });
    }
    showToast(isHost ? "Meeting ended" : "You left the meeting");
    router.push(`/meetings/${meeting.id}`);
  };

  return (
    <div className="flex h-screen w-full min-w-0 overflow-hidden bg-[#0b101b]">
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <MeetingHeader
          meeting={liveMeeting}
          remotes={remotes}
          activeParticipants={activeParticipants}
        />
        <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <ParticipantGrid
            meeting={liveMeeting}
            remotes={remotes}
            activeParticipants={activeParticipants}
          />
        </div>
        <BottomControls
          onEnd={handleEnd}
          ending={ending}
          onLeaveCall={leaveCall}
          extraError={callError}
        />
      </div>
      <MeetingSidebar meeting={liveMeeting} />
    </div>
  );
}

export default function MeetingRoomPage() {
  return (
    <MeetingRoomProvider>
      <MeetingRoomInner />
    </MeetingRoomProvider>
  );
}
