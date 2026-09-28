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
import { usePathname, useRouter } from "next/navigation";
import { io, type Socket } from "socket.io-client";

import IncomingMeetingCall from "@/app/components/meetingRoom/IncomingMeetingCall";
import { useToast } from "@/app/components/ui/Toast";
import { useActiveMeeting } from "@/app/context/ActiveMeetingContext";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import {
  api,
  type DirectMessageDto,
  type IncomingCallDto,
  type NotificationDto,
} from "@/app/lib/api";
import { parseDirectMessage } from "@/app/lib/direct-message";
import { NOTIFICATION_TYPES, REALTIME_EVENTS } from "@/lib/notification-types";
import {
  meetingPresenceId,
  parsePresenceSnapshot,
} from "@/app/lib/meeting-presence-id";

type MeetingPresenceMap = Record<string, number>;
type MeetingStatusEvent = {
  meetingId: string;
  status: string;
  receivedAt: number;
} | null;

export type FloatingChatPeer = {
  id: number;
  name: string;
  avatar: string | null;
  online?: boolean;
};

export type DirectMessageTypingEvent = {
  senderUserId: number;
  recipientUserId: number;
  typing: boolean;
};

type RealtimeContextValue = {
  callStatusVersion: number;
  presenceByMeetingId: MeetingPresenceMap;
  socketConnected: boolean;
  socketId: string | null;
  activeParticipantCount: (meetingId: number | string) => number;
  joinMeetingPresence: (meetingId: number | string) => void;
  leaveMeetingPresence: (meetingId: number | string) => void;
  liveRoomSync: number;
  meetingStatusEvent: MeetingStatusEvent;
  unreadDirectMessageCount: number;
  refreshDirectMessageUnread: () => Promise<void>;
  floatingChatPeer: FloatingChatPeer | null;
  openDirectChat: (peer: FloatingChatPeer) => void;
  closeDirectChat: () => void;
  subscribeDirectMessage: (
    handler: (message: DirectMessageDto) => void
  ) => () => void;
  subscribeDirectMessageTyping: (
    handler: (event: DirectMessageTypingEvent) => void
  ) => () => void;
  subscribeDirectMessageRead: (handler: () => void) => () => void;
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
  meetingStatusEvent: null,
  unreadDirectMessageCount: 0,
  refreshDirectMessageUnread: async () => undefined,
  floatingChatPeer: null,
  openDirectChat: () => undefined,
  closeDirectChat: () => undefined,
  subscribeDirectMessage: () => () => undefined,
  subscribeDirectMessageTyping: () => () => undefined,
  subscribeDirectMessageRead: () => () => undefined,
});

function signalingUrl() {
  const configured = process.env.NEXT_PUBLIC_SIGNALING_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return "http://127.0.0.1:3002";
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
  const { activeMeetingId } = useActiveMeeting();
  const pathname = usePathname();
  const router = useRouter();
  const [callStatusVersion, setCallStatusVersion] = useState(0);
  const [presenceByMeeting, setPresenceByMeeting] = useState<MeetingPresenceMap>(
    {}
  );
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketId, setSocketId] = useState<string | null>(null);
  const [liveRoomSync, setLiveRoomSync] = useState(0);
  const [meetingStatusEvent, setMeetingStatusEvent] =
    useState<MeetingStatusEvent>(null);
  const [unreadDirectMessageCount, setUnreadDirectMessageCount] = useState(0);
  const [floatingChatPeer, setFloatingChatPeer] =
    useState<FloatingChatPeer | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCallDto | null>(null);
  const [incomingCallBusy, setIncomingCallBusy] = useState<
    "join" | "decline" | null
  >(null);
  const socketRef = useRef<Socket | null>(null);
  const joinedPresenceRef = useRef<string | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const userIdRef = useRef<number | undefined>(user?.userId);
  const ingestNotificationRef = useRef(ingestNotification);
  const refreshRef = useRef(refresh);
  const showToastRef = useRef(showToast);
  const dmListenersRef = useRef(new Set<(message: DirectMessageDto) => void>());
  const dmTypingListenersRef = useRef(
    new Set<(event: DirectMessageTypingEvent) => void>()
  );
  const dmReadListenersRef = useRef(new Set<() => void>());
  const refreshDirectMessageUnread = useCallback(async () => {
    const result = await api.directMessageInbox();
    if (result.ok && result.data) {
      setUnreadDirectMessageCount(result.data.unreadCount);
    }
  }, []);

  const openDirectChat = useCallback((peer: FloatingChatPeer) => {
    setFloatingChatPeer(peer);
  }, []);

  const closeDirectChat = useCallback(() => {
    setFloatingChatPeer(null);
  }, []);

  useEffect(() => {
    userIdRef.current = user?.userId;
    ingestNotificationRef.current = ingestNotification;
    refreshRef.current = refresh;
    showToastRef.current = showToast;
  }, [ingestNotification, refresh, showToast, user?.userId]);

  const joinMeetingPresence = useCallback((meetingId: number | string) => {
    const key = meetingPresenceId(meetingId);
    if (!key) return;
    joinedPresenceRef.current = key;
    const socket = socketRef.current;
    socket?.emit(REALTIME_EVENTS.meetingPresenceJoin, {
      meetingId: key,
      userId: userIdRef.current,
    });
    void api.joinLivePresence(key).then((result) => {
      if (!result.ok || !result.data) return;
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

      socket.on(REALTIME_EVENTS.meetingCall, (payload: IncomingCallDto) => {
        if (!payload?.meeting_call_id) return;
        setIncomingCall(payload);
      });
      socket.on(
        REALTIME_EVENTS.meetingCallCancelled,
        (payload: { meeting_call_id?: number }) => {
          setIncomingCall((current) =>
            !current ||
            (payload.meeting_call_id &&
              current.meeting_call_id !== payload.meeting_call_id)
              ? current
              : null
          );
        }
      );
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
        if (Object.keys(next).length === 0) return;
        setPresenceByMeeting((current) => ({ ...current, ...next }));
      };
      const syncMeetingPresence = (payload: {
        meetingId?: unknown;
        activeParticipantCount?: unknown;
      }) => {
        const update = applyPresenceUpdate(payload);
        if (!update) return;
        setPresenceByMeeting((current) => ({
          ...current,
          [update.meetingId]: update.activeParticipantCount,
        }));
      };
      socket.on(REALTIME_EVENTS.meetingPresenceSnapshot, onSnapshot);
      socket.on(REALTIME_EVENTS.meetingPresenceGetAll, onSnapshot);
      socket.on("presence-snapshot", onSnapshot);
      socket.on(
        REALTIME_EVENTS.meetingPresenceUpdate,
        (payload: { meetingId?: unknown; activeParticipantCount?: unknown }) => {
          syncMeetingPresence(payload);
        }
      );
      socket.on(REALTIME_EVENTS.workspaceInvitationResponded, () => {
        void refreshRef.current();
      });
      socket.on(REALTIME_EVENTS.workspaceOwnershipResponded, () => {
        void refreshRef.current();
      });
      socket.on(REALTIME_EVENTS.meetingStatusChanged, (payload: {
        meetingId?: unknown;
        status?: string;
        activeParticipantCount?: unknown;
      }) => {
        if (!payload?.status) return;
        syncMeetingPresence(payload);
        const meetingId = meetingPresenceId(payload.meetingId);
        if (meetingId) {
          setMeetingStatusEvent({
            meetingId,
            status: payload.status,
            receivedAt: Date.now(),
          });
        }
        setLiveRoomSync((value) => value + 1);
        void refreshRef.current();
      });
      socket.on(REALTIME_EVENTS.meetingParticipantsUpdated, (payload: {
        meetingId?: unknown;
        activeParticipantCount?: unknown;
      }) => {
        syncMeetingPresence(payload);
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
      socket.on(REALTIME_EVENTS.directMessage, (payload: unknown) => {
        const next = parseDirectMessage(payload);
        if (!next) return;
        for (const listener of dmListenersRef.current) listener(next);
        const myId = userIdRef.current;
        if (!myId || next.sender.id === myId) return;
        void refreshDirectMessageUnread();
      });
      socket.on(
        REALTIME_EVENTS.directMessageTyping,
        (payload: DirectMessageTypingEvent) => {
          if (!payload?.senderUserId) return;
          for (const listener of dmTypingListenersRef.current) listener(payload);
        }
      );
      socket.on(REALTIME_EVENTS.directMessageRead, () => {
        for (const listener of dmReadListenersRef.current) listener();
      });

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
  }, [ready, refreshDirectMessageUnread, user?.userId]);

  useEffect(() => {
    if (!ready || !user) return;
    const initial = window.setTimeout(() => {
      void refreshDirectMessageUnread();
    }, 0);
    const timer = window.setInterval(() => {
      void refreshDirectMessageUnread();
    }, 15_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [ready, refreshDirectMessageUnread, user?.userId]);

  useEffect(() => {
    if (!ready || !user) return;
    void api.heartbeatPresence();
    const timer = window.setInterval(() => {
      void api.heartbeatPresence();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [ready, user?.userId]);

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;
    const pullIncomingCall = async () => {
      const result = await api.incomingCalls();
      if (cancelled || !result.ok || !result.data) return;
      setIncomingCall(result.data[0] ?? null);
    };
    void pullIncomingCall();
    const timer = window.setInterval(() => {
      void pullIncomingCall();
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [ready, user?.userId]);

  useEffect(() => {
    if (!incomingCall?.expires_at) return;
    const delay = Math.max(
      0,
      new Date(incomingCall.expires_at).getTime() - Date.now()
    );
    const timer = window.setTimeout(() => {
      void api.missMeetingCall(incomingCall.meeting_call_id);
      setIncomingCall(null);
      setIncomingCallBusy(null);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [incomingCall]);

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;
    const pull = async () => {
      const result = await api.livePresence();
      if (cancelled || !result.ok || !result.data) return;
      const next = parsePresenceSnapshot(result.data);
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
    const roomId = match
      ? String(Number(match[1]))
      : meetingPresenceId(activeMeetingId);
    const previous = joinedPresenceRef.current;
    if (roomId) {
      joinMeetingPresence(roomId);
    } else if (previous) {
      leaveMeetingPresence(previous);
    }
  }, [activeMeetingId, joinMeetingPresence, leaveMeetingPresence, pathname]);

  const joinIncomingCall = useCallback(async () => {
    if (!incomingCall || incomingCallBusy) return;
    setIncomingCallBusy("join");
    const result = await api.joinMeetingCall(incomingCall.meeting_call_id);
    if (!result.ok || !result.data) {
      showToast(result.message || "Unable to join this call.", "error");
      setIncomingCallBusy(null);
      return;
    }
    const meetingId = result.data.meeting_id;
    setIncomingCall(null);
    setIncomingCallBusy(null);
    router.push(`/meetings/${meetingId}/room`);
  }, [incomingCall, incomingCallBusy, router, showToast]);

  const subscribeDirectMessage = useCallback(
    (handler: (message: DirectMessageDto) => void) => {
      dmListenersRef.current.add(handler);
      return () => {
        dmListenersRef.current.delete(handler);
      };
    },
    []
  );

  const subscribeDirectMessageTyping = useCallback(
    (handler: (event: DirectMessageTypingEvent) => void) => {
      dmTypingListenersRef.current.add(handler);
      return () => {
        dmTypingListenersRef.current.delete(handler);
      };
    },
    []
  );

  const subscribeDirectMessageRead = useCallback((handler: () => void) => {
    dmReadListenersRef.current.add(handler);
    return () => {
      dmReadListenersRef.current.delete(handler);
    };
  }, []);

  const declineIncomingCall = useCallback(async () => {
    if (!incomingCall || incomingCallBusy) return;
    setIncomingCallBusy("decline");
    const result = await api.declineMeetingCall(incomingCall.meeting_call_id);
    if (!result.ok) {
      showToast(result.message || "Unable to decline this call.", "error");
      setIncomingCallBusy(null);
      return;
    }
    setIncomingCall(null);
    setIncomingCallBusy(null);
  }, [incomingCall, incomingCallBusy, showToast]);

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
        meetingStatusEvent,
        unreadDirectMessageCount,
        refreshDirectMessageUnread,
        floatingChatPeer,
        openDirectChat,
        closeDirectChat,
        subscribeDirectMessage,
        subscribeDirectMessageTyping,
        subscribeDirectMessageRead,
      }}
    >
      {children}
      {incomingCall ? (
        <IncomingMeetingCall
          call={incomingCall}
          busy={incomingCallBusy}
          onJoin={() => void joinIncomingCall()}
          onDecline={() => void declineIncomingCall()}
        />
      ) : null}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
