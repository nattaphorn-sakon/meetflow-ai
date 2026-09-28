"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import MeetingHeader from "@/app/components/meetingRoom/MeetingHeader";
import ParticipantGrid from "@/app/components/meetingRoom/ParticipantGrid";
import BottomControls from "@/app/components/meetingRoom/BottomControls";
import MeetingSidebar from "@/app/components/meetingRoom/MeetingSidebar";
import { useMeetingRoom } from "@/app/context/MeetingRoomContext";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { useMeetingById } from "@/app/hooks/useMeetingById";
import { useWebRtcMeeting } from "@/app/hooks/useWebRtcMeeting";
import { useMeetingTranscription } from "@/app/hooks/useMeetingTranscription";
import { useMeetingChat } from "@/app/hooks/useMeetingChat";
import { useAuth } from "@/app/context/AuthContext";
import { useRealtime } from "@/app/context/RealtimeContext";
import { useActiveMeeting } from "@/app/context/ActiveMeetingContext";
import { api } from "@/app/lib/api";
import { mapMeeting } from "@/app/lib/map-meeting";
import {
  meetingLifecycle,
  meetingUiStatusFromRaw,
  preferMeetingStatus,
} from "@/app/lib/meeting-status";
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

type MeetingRoomSessionProps = {
  meetingId: string;
  compact?: boolean;
};

export default function MeetingRoomSession({
  meetingId,
  compact = false,
}: MeetingRoomSessionProps) {
  const router = useRouter();
  const roomId = asRoomId(meetingId);
  const { meeting, loading, missing } = useMeetingById(roomId);
  const { addMeeting } = useApp();
  const { user } = useAuth();
  const {
    leaveMeetingPresence,
    socketConnected,
    liveRoomSync,
    meetingStatusEvent,
  } = useRealtime();
  const { showToast } = useToast();
  const { closeActiveMeeting, registerLeaveHandler } = useActiveMeeting();
  const {
    stream,
    outgoingStream,
    cameraOn,
    micOn,
    screenSharing,
    stopAll,
  } = useMeetingRoom();
  const [ending, setEnding] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [joining, setJoining] = useState(true);
  const [joined, setJoined] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const joinedAtRef = useRef(0);
  const endingRef = useRef(false);
  const [roomStatus, setRoomStatus] = useState<MeetingStatus>(
    meeting?.status ?? "Upcoming"
  );
  const [activeParticipants, setActiveParticipants] = useState<ActiveParticipant[]>([]);
  const meetingRef = useRef(meeting);
  useEffect(() => {
    meetingRef.current = meeting;
  }, [meeting]);
  const { remotes, callError, leaveCall, signalReady, emitMeetingEvent, onMeetingEvent, sendMeetingChat } =
    useWebRtcMeeting(
      user && roomId && joined ? roomId : null,
      outgoingStream,
      { cameraOn: cameraOn || screenSharing, micOn, screenSharing },
      {
        userId: user?.userId,
        name: user?.fullName || user?.email,
        email: user?.email,
      }
    );
  const { lines: transcripts, error: transcriptError, listening } = useMeetingTranscription({
    meetingId: roomId,
    enabled: Boolean(user && roomId && joined),
    micOn,
    stream,
    user,
    signalReady,
    emitMeetingEvent,
    onMeetingEvent,
  });
  const {
    messages: chatMessages,
    sending: chatSending,
    error: chatError,
    loaded: chatLoaded,
    send: sendChat,
  } = useMeetingChat({
    meetingId: roomId,
    enabled: Boolean(user && roomId && joined),
    sendMeetingChat,
    onMeetingEvent,
  });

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
    const timer = window.setTimeout(() => {
      setRoomStatus((current) =>
        meetingUiStatusFromRaw(preferMeetingStatus(current, meeting.status))
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [meeting?.status]);

  useEffect(() => {
    if (!roomId || !user) return;
    let cancelled = false;

    const join = async () => {
      setJoining(true);
      setJoined(false);
      setJoinError(null);
      const result = await api.joinMeetingRoom(roomId);
      if (cancelled) return;
      if (!result.ok || !result.data) {
        setJoining(false);
        setJoinError(result.message || "Unable to join this meeting.");
        return;
      }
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
      joinedAtRef.current = Date.now();
      setJoined(true);
      setJoining(false);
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
      if (!cancelled) await refreshActiveParticipants();
    };

    void join();
    return () => {
      cancelled = true;
    };
  }, [addMeeting, refreshActiveParticipants, roomId, user]);

  useEffect(() => {
    if (!roomId || !user) return;
    const timer = window.setTimeout(
      () => void refreshActiveParticipants(),
      0
    );
    return () => window.clearTimeout(timer);
  }, [liveRoomSync, refreshActiveParticipants, roomId, socketConnected, user]);

  const leaveRoom = useCallback(async () => {
    if (endingRef.current || !roomId) return;
    endingRef.current = true;
    setEnding(true);
    try {
      await api.leaveMeetingCall(Number(roomId));
      leaveCall();
      stopAll();
      leaveMeetingPresence(roomId);
      closeActiveMeeting();
      showToast("You left the meeting");
      router.push(`/meetings/${roomId}`);
    } catch (error) {
      endingRef.current = false;
      setEnding(false);
      showToast(
        error instanceof Error ? error.message : "Unable to leave the meeting.",
        "error"
      );
    }
  }, [
    closeActiveMeeting,
    leaveCall,
    leaveMeetingPresence,
    roomId,
    router,
    showToast,
    stopAll,
  ]);

  useEffect(() => {
    registerLeaveHandler(() => {
      void leaveRoom();
    });
    return () => registerLeaveHandler(null);
  }, [leaveRoom, registerLeaveHandler]);

  useEffect(() => {
    if (
      !joined ||
      ending ||
      !meetingStatusEvent ||
      meetingStatusEvent.meetingId !== roomId ||
      meetingStatusEvent.receivedAt < joinedAtRef.current ||
      meetingLifecycle(meetingStatusEvent.status) !== "ENDED"
    ) {
      return;
    }
    endingRef.current = true;
    setEnding(true);
    leaveCall();
    stopAll();
    leaveMeetingPresence(roomId);
    void api.leaveMeetingCall(Number(roomId));
    closeActiveMeeting();
    showToast("The host ended the meeting");
    router.replace(`/meetings/${roomId}`);
  }, [
    closeActiveMeeting,
    ending,
    joined,
    leaveCall,
    leaveMeetingPresence,
    meetingStatusEvent,
    roomId,
    router,
    showToast,
    stopAll,
  ]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50 text-slate-900 dark:bg-[#0b101b] dark:text-white">
        Loading meeting...
      </div>
    );
  }

  if (missing || !meeting) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50 text-slate-900 dark:bg-[#0b101b] dark:text-white">
        Meeting not found
      </div>
    );
  }

  if (joining) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-50 text-slate-900 dark:bg-[#0b101b] dark:text-white">
        Joining meeting...
      </div>
    );
  }

  if (joinError || !joined) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center text-slate-900 dark:bg-[#0b101b] dark:text-white">
        <p className="text-rose-400">{joinError || "Unable to join this meeting."}</p>
        <button
          type="button"
          className="rounded-full bg-blue-600 px-5 py-2 font-medium hover:bg-blue-700"
          onClick={() => router.replace(`/meetings/${meeting.id}`)}
        >
          Back to meeting
        </button>
      </div>
    );
  }

  const liveMeeting = { ...meeting, status: roomStatus };

  return (
    <div className="relative flex h-full min-h-0 w-full min-w-0 overflow-hidden bg-slate-50 dark:bg-[#0b101b]">
      <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <MeetingHeader
          meeting={liveMeeting}
          remotes={remotes}
          activeParticipants={activeParticipants}
          compact={compact}
        />
        <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <ParticipantGrid
            meeting={liveMeeting}
            remotes={remotes}
            activeParticipants={activeParticipants}
          />
        </div>
        <BottomControls
          onEnd={() => void leaveRoom()}
          ending={ending}
          onLeaveCall={leaveCall}
          extraError={callError}
          onNotes={() => setNotesOpen((open) => !open)}
          notesOpen={notesOpen}
          hideNotesOnWide={!compact}
        />
      </div>
      {notesOpen ? (
        <button
          type="button"
          aria-label="Close panel"
          className="absolute inset-0 z-40 bg-slate-900/40 min-[700px]:hidden"
          onClick={() => setNotesOpen(false)}
        />
      ) : null}
      <div
        className={
          compact
            ? notesOpen
              ? "absolute inset-y-0 right-0 z-50 flex h-full w-full max-w-80"
              : "hidden"
            : notesOpen
              ? "absolute inset-y-0 right-0 z-50 flex h-full w-full max-w-80 min-[700px]:relative min-[700px]:inset-auto min-[700px]:z-auto min-[700px]:max-w-none"
              : "hidden min-[700px]:relative min-[700px]:flex"
        }
      >
        <MeetingSidebar
          meeting={liveMeeting}
          transcripts={transcripts}
          transcriptError={transcriptError}
          listening={listening}
          timezone={user?.timezone}
          currentUserId={user?.userId}
          chatMessages={chatMessages}
          chatLoaded={chatLoaded}
          chatSending={chatSending}
          chatError={chatError}
          onSendChat={sendChat}
          onClose={
            compact || notesOpen ? () => setNotesOpen(false) : undefined
          }
        />
      </div>
    </div>
  );
}
