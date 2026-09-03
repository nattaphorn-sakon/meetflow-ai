"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { io, type Socket } from "socket.io-client";

import { useToast } from "@/app/components/ui/Toast";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { api, type NotificationDto } from "@/app/lib/api";
import { NOTIFICATION_TYPES, REALTIME_EVENTS } from "@/lib/notification-types";
import {
  meetingPresenceId,
  parsePresenceSnapshot,
} from "@/app/lib/meeting-presence-id";

type MeetingPresenceMap = Record<string, number>;

type RealtimeContextValue = {
  callStatusVersion: number;
  presenceByMeetingId: MeetingPresenceMap;
  socketConnected: boolean;
  socketId: string | null;
  activeParticipantCount: (meetingId: number | string) => number;
  joinMeetingPresence: (meetingId: number | string) => void;
  leaveMeetingPresence: (meetingId: number | string) => void;
  liveRoomSync: number;
};

const RealtimeContext = createContext<RealtimeContextValue>({
  callStatusVersion: 0,
  presenceByMeetingId: {},
  socketConnected: false,
  socketId: null,
  activeParticipantCount: () => 0,
  joinMeetingPresence: () => undefined,
  leaveMeetingPresence: () => undefined,
  liveRoomSync: 0,
});

function signalingUrl() {
  return process.env.NEXT_PUBLIC_SIGNALING_URL || "http://127.0.0.1:3002";
}

function applyPresenceUpdate(payload: {
  meetingId?: unknown;
  activeParticipantCount?: unknown;
}): { meetingId: string; activeParticipantCount: number } | null {
  const meetingId = meetingPresenceId(payload?.meetingId);
  const count = Number(payload?.activeParticipantCount);
  if (!meetingId || !Number.isFinite(count)) return null;
  return { meetingId, activeParticipantCount: Math.max(0, count) };
}

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  const { ingestNotification, refresh } = useApp();
  const { showToast } = useToast();
  const pathname = usePathname();
  const [callStatusVersion, setCallStatusVersion] = useState(0);
  const [presenceByMeeting, setPresenceByMeeting] = useState<MeetingPresenceMap>(
    {}
  );
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketId, setSocketId] = useState<string | null>(null);
  const [liveRoomSync, setLiveRoomSync] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const joinedPresenceRef = useRef<string | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const userIdRef = useRef<number | undefined>(user?.userId);
  userIdRef.current = user?.userId;
  const ingestNotificationRef = useRef(ingestNotification);
  ingestNotificationRef.current = ingestNotification;
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const joinMeetingPresence = useCallback((meetingId: number | string) => {
    const key = meetingPresenceId(meetingId);
    if (!key) return;
    joinedPresenceRef.current = key;
    const socket = socketRef.current;
    console.log("[ROOM]", {
      meetingId: key,
      authenticatedUserId: userIdRef.current,
      socketConnected: Boolean(socket?.connected),
      socketId: socket?.id ?? null,
    });
    socket?.emit(REALTIME_EVENTS.meetingPresenceJoin, {
      meetingId: key,
      userId: userIdRef.current,
    });
    void api.joinLivePresence(key).then((result) => {
      if (!result.ok || !result.data) return;
      console.log("[SERVER PRESENCE]", result.data);
      setPresenceByMeeting(result.data.meetings);
    });
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
    heartbeatRef.current = setInterval(() => {
      void api.joinLivePresence(key);
    }, 4000);
  }, []);

  const leaveMeetingPresence = useCallback((meetingId: number | string) => {
    const key = meetingPresenceId(meetingId);
    if (!key) return;
    if (joinedPresenceRef.current === key) {
      joinedPresenceRef.current = null;
    }
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
    socketRef.current?.emit(REALTIME_EVENTS.meetingPresenceLeave, {
      meetingId: key,
      userId: userIdRef.current,
    });
    void api.leaveLivePresence(key).then((result) => {
      if (!result.ok || !result.data) return;
      setPresenceByMeeting(result.data.meetings);
    });
    void fetch(`/api/meetings/${key}/live`, {
      method: "DELETE",
      credentials: "include",
      keepalive: true,
    });
  }, []);

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;

    const requestSnapshot = (socket: Socket) => {
      socket.emit(REALTIME_EVENTS.meetingPresenceGetAll);
      socket.emit(REALTIME_EVENTS.meetingPresenceSnapshot);
    };

    const emitJoinIfNeeded = (socket: Socket) => {
      const meetingId = joinedPresenceRef.current;
      if (!meetingId) return;
      socket.emit(REALTIME_EVENTS.meetingPresenceJoin, {
        meetingId,
        userId: userIdRef.current,
      });
    };

    (async () => {
      const tokenRes = await api.realtimeToken();
      if (!tokenRes.ok || !tokenRes.data?.token || cancelled) return;
      const socket = io(signalingUrl(), {
        auth: { token: tokenRes.data.token },
        transports: ["websocket", "polling"],
      });
      socketRef.current = socket;

      socket.on("connect", () => {
        setSocketConnected(true);
        setSocketId(socket.id ?? null);
        console.log("[MEETINGS SOCKET]", {
          connected: socket.connected,
          socketId: socket.id,
        });
        requestSnapshot(socket);
        emitJoinIfNeeded(socket);
      });
      socket.on("disconnect", () => {
        setSocketConnected(false);
        setSocketId(null);
      });

      socket.on(REALTIME_EVENTS.notificationNew, (payload: { notification?: NotificationDto }) => {
        if (!payload?.notification) return;
        if (payload.notification.type === NOTIFICATION_TYPES.meetingCall) return;
        ingestNotificationRef.current(payload.notification);
        showToastRef.current(payload.notification.title, "info");
      });

      socket.on(REALTIME_EVENTS.meetingCallStatus, () => {
        setCallStatusVersion((value) => value + 1);
      });
      socket.on(REALTIME_EVENTS.meetingCallAccepted, () => {
        setCallStatusVersion((value) => value + 1);
      });
      socket.on(REALTIME_EVENTS.meetingCallDeclined, () => {
        setCallStatusVersion((value) => value + 1);
      });
      const onSnapshot = (payload: unknown) => {
        const next = parsePresenceSnapshot(payload);
        console.log("[PRESENCE SNAPSHOT]", { raw: payload, parsed: next });
        if (Object.keys(next).length === 0) return;
        setPresenceByMeeting((current) => ({ ...current, ...next }));
      };
      socket.on(REALTIME_EVENTS.meetingPresenceSnapshot, onSnapshot);
      socket.on(REALTIME_EVENTS.meetingPresenceGetAll, onSnapshot);
      socket.on("presence-snapshot", onSnapshot);
      socket.on(
        REALTIME_EVENTS.meetingPresenceUpdate,
        (payload: { meetingId?: unknown; activeParticipantCount?: unknown }) => {
          const update = applyPresenceUpdate(payload);
          console.log("[MEETINGS PAGE]", { event: "meeting:presence:update", raw: payload, update });
          if (!update) return;
          setPresenceByMeeting((current) => {
            const next = {
              ...current,
              [update.meetingId]: update.activeParticipantCount,
            };
            console.log("[MEETINGS PAGE]", {
              presenceByMeetingId: next,
              meetingId: update.meetingId,
              activeCount: update.activeParticipantCount,
            });
            return next;
          });
        }
      );
      socket.on(REALTIME_EVENTS.workspaceInvitationResponded, () => {
        void refreshRef.current();
      });
      socket.on(REALTIME_EVENTS.meetingStatusChanged, (payload: { meetingId?: unknown; status?: string }) => {
        if (!payload?.status) return;
        setLiveRoomSync((value) => value + 1);
        void refreshRef.current();
      });
      socket.on(REALTIME_EVENTS.meetingParticipantsUpdated, () => {
        setLiveRoomSync((value) => value + 1);
        void refreshRef.current();
      });
      socket.on(REALTIME_EVENTS.participantJoined, () => {
        setLiveRoomSync((value) => value + 1);
      });
      socket.on(REALTIME_EVENTS.participantLeft, () => {
        setLiveRoomSync((value) => value + 1);
      });
      socket.on(
        REALTIME_EVENTS.workspaceInvitation,
        (payload: { notification?: NotificationDto }) => {
          if (payload?.notification) ingestNotificationRef.current(payload.notification);
        }
      );

      if (socket.connected) {
        requestSnapshot(socket);
        emitJoinIfNeeded(socket);
      }
    })();

    return () => {
      cancelled = true;
      setSocketConnected(false);
      setSocketId(null);
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [ready, user?.userId]);

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;
    const pull = async () => {
      const result = await api.livePresence();
      if (cancelled || !result.ok || !result.data) return;
      const next = parsePresenceSnapshot(result.data);
      console.log("[MEETINGS PAGE]", { presenceByMeetingId: next });
      setPresenceByMeeting(next);
    };
    void pull();
    const timer = window.setInterval(() => {
      void pull();
    }, 1500);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [ready, user?.userId]);

  const activeParticipantCount = useCallback(
    (meetingId: number | string) =>
      presenceByMeeting[meetingPresenceId(meetingId)] ?? 0,
    [presenceByMeeting]
  );

  useEffect(() => {
    const match = pathname.match(/^\/meetings\/(\d+)\/room\/?$/);
    const roomId = match ? String(Number(match[1])) : "";
    const previous = joinedPresenceRef.current;
    if (roomId) {
      joinMeetingPresence(roomId);
    } else if (previous) {
      leaveMeetingPresence(previous);
    }
  }, [joinMeetingPresence, leaveMeetingPresence, pathname]);

  useEffect(() => {
    if (!pathname.startsWith("/meetings") || !socketConnected) return;
    const socket = socketRef.current;
    console.log("[MEETINGS SOCKET]", {
      connected: Boolean(socket?.connected),
      socketId: socket?.id ?? null,
      presenceByMeetingId: presenceByMeeting,
    });
  }, [pathname, presenceByMeeting, socketConnected]);

  return (
    <RealtimeContext.Provider
      value={{
        callStatusVersion,
        presenceByMeetingId: presenceByMeeting,
        socketConnected,
        socketId,
        activeParticipantCount,
        joinMeetingPresence,
        leaveMeetingPresence,
        liveRoomSync,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
