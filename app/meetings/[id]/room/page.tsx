"use client";

import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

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

function notifyMeetingEnded(meetingId: string) {
  if (window.parent === window) return;
  window.parent.postMessage(
    { type: "meetflow-meeting-ended", meetingId },
    window.location.origin
  );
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

function MeetingRoomInner({ compact = false }: { compact?: boolean }) {
  const params = useParams<{ id: string | string[] }>();
  const router = useRouter();
  const routeMeetingId = asRoomId(parseRouteId(params.id));
  const { meeting, loading, missing } = useMeetingById(params.id);
  const { addMeeting } = useApp();
  const { user } = useAuth();
  const {
    leaveMeetingPresence,
    socketConnected,
    liveRoomSync,
    meetingStatusEvent,
  } = useRealtime();
  const { showToast } = useToast();
  const { closeActiveMeeting } = useActiveMeeting();
  const {
    stream,
    outgoingStream,
    cameraOn,
    micOn,
    screenSharing,
    stopAll,
  } = useMeetingRoom();
  const [ending, setEnding] = useState(false);
  const [joining, setJoining] = useState(true);
  const [joined, setJoined] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const joinedAtRef = useRef(0);
  const [roomStatus, setRoomStatus] = useState<MeetingStatus>(
    meeting?.status ?? "Upcoming"
  );
  const [activeParticipants, setActiveParticipants] = useState<ActiveParticipant[]>([]);
  const roomId = routeMeetingId || asRoomId(meeting?.id);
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
    setEnding(true);
    leaveCall();
    stopAll();
    leaveMeetingPresence(roomId);
    void api.leaveMeetingCall(Number(roomId));
    notifyMeetingEnded(roomId);
    showToast("The host ended the meeting");
    router.replace(`/meetings/${roomId}`);
  }, [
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
      <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-[#0b101b] dark:text-white">
        Loading meeting...
      </div>
    );
  }

  if (missing || !meeting) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-[#0b101b] dark:text-white">
        Meeting not found
      </div>
    );
  }

  if (joining) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-[#0b101b] dark:text-white">
        Joining meeting...
      </div>
    );
  }

  if (joinError || !joined) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center text-slate-900 dark:bg-[#0b101b] dark:text-white">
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

  const handleEnd = async () => {
    if (ending) return;
    setEnding(true);
    try {
      await api.leaveMeetingCall(meeting.id);
      leaveCall();
      stopAll();
      leaveMeetingPresence(roomId);
      notifyMeetingEnded(roomId);
      closeActiveMeeting();
      showToast("You left the meeting");
      router.push(`/meetings/${meeting.id}`);
    } catch (error) {
      setEnding(false);
      showToast(
        error instanceof Error ? error.message : "Unable to leave the meeting.",
        "error"
      );
    }
  };

  return (
    <div className="flex h-screen w-full min-w-0 overflow-hidden bg-slate-50 dark:bg-[#0b101b]">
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
          onEnd={handleEnd}
          ending={ending}
          onLeaveCall={leaveCall}
          extraError={callError}
        />
      </div>
      <div className="hidden min-[700px]:flex">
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
        />
      </div>
    </div>
  );
}

function MeetingRoomEntry() {
  const params = useParams<{ id: string | string[] }>();
  const pathname = usePathname();
  const meetingId = asRoomId(parseRouteId(params.id));
  const { openActiveMeeting } = useActiveMeeting();
  const searchParams = useSearchParams();
  const embedded = searchParams.get("embedded") === "1";
  const compact = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("resize", onChange);
      return () => window.removeEventListener("resize", onChange);
    },
    () => window.innerWidth < 700,
    () => false
  );

  // Keep the persistent PiP session linked, but render the room in the
  // top-level page (not only inside an iframe) so mobile browsers can
  // grant camera/microphone permissions reliably.
  useEffect(() => {
    if (!meetingId) return;
    if (
      pathname !== `/meetings/${meetingId}/room` &&
      pathname !== `/meetings/${meetingId}/room/`
    ) {
      return;
    }
    openActiveMeeting(meetingId);
  }, [meetingId, openActiveMeeting, pathname]);

  useEffect(() => {
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  return (
    <div
      className={
        embedded
          ? "fixed inset-0 z-50 overflow-hidden bg-slate-50 dark:bg-[#0b101b]"
          : "fixed inset-0 z-40 overflow-hidden bg-slate-50 dark:bg-[#0b101b]"
      }
    >
      <MeetingRoomProvider>
        <MeetingRoomInner compact={compact} />
      </MeetingRoomProvider>
    </div>
  );
}

export default function MeetingRoomPage() {
  return (
    <Suspense fallback={<div className="h-screen bg-slate-50 dark:bg-[#0b101b]" />}>
      <MeetingRoomEntry />
    </Suspense>
  );
}
