"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

type ActiveMeetingContextValue = {
  activeMeetingId: string | null;
  openActiveMeeting: (meetingId: string) => void;
  closeActiveMeeting: () => void;
  leaveActiveMeeting: () => void;
  registerLeaveHandler: (handler: (() => void) | null) => void;
};

const ActiveMeetingContext = createContext<ActiveMeetingContextValue | null>(
  null
);

function meetingRoomPath(meetingId: string) {
  return `/meetings/${meetingId}/room`;
}

function isMeetingRoomPath(pathname: string, meetingId: string) {
  const roomPath = meetingRoomPath(meetingId);
  return pathname === roomPath || pathname === `${roomPath}/`;
}

export function ActiveMeetingProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(null);
  const leftMeetingIdRef = useRef<string | null>(null);
  const prevPathnameRef = useRef(pathname);
  const leaveHandlerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const match = pathname.match(/^\/meetings\/(\d+)\/room\/?$/);
    if (match) {
      const id = String(Number(match[1]));
      const roomPath = meetingRoomPath(id);
      const prev = prevPathnameRef.current;
      const enteringFromOutside =
        prev !== roomPath && prev !== `${roomPath}/`;
      if (enteringFromOutside) leftMeetingIdRef.current = null;
      if (leftMeetingIdRef.current !== id) {
        setActiveMeetingId(id);
      }
    }
    prevPathnameRef.current = pathname;
  }, [pathname]);

  const openActiveMeeting = useCallback(
    (meetingId: string) => {
      const normalized = String(meetingId).trim();
      if (!normalized) return;
      if (!isMeetingRoomPath(pathname, normalized)) return;

      const roomPath = meetingRoomPath(normalized);
      const enteringFromOutside = prevPathnameRef.current !== roomPath
        && prevPathnameRef.current !== `${roomPath}/`;

      if (enteringFromOutside) {
        leftMeetingIdRef.current = null;
        setActiveMeetingId(normalized);
        return;
      }

      if (leftMeetingIdRef.current === normalized) return;
      setActiveMeetingId(normalized);
    },
    [pathname]
  );

  const closeActiveMeeting = useCallback(() => {
    leaveHandlerRef.current = null;
    setActiveMeetingId((current) => {
      if (current) leftMeetingIdRef.current = current;
      return null;
    });
  }, []);

  const registerLeaveHandler = useCallback((handler: (() => void) | null) => {
    leaveHandlerRef.current = handler;
  }, []);

  const leaveActiveMeeting = useCallback(() => {
    if (leaveHandlerRef.current) {
      leaveHandlerRef.current();
      return;
    }
    closeActiveMeeting();
  }, [closeActiveMeeting]);

  const value = useMemo(
    () => ({
      activeMeetingId,
      openActiveMeeting,
      closeActiveMeeting,
      leaveActiveMeeting,
      registerLeaveHandler,
    }),
    [
      activeMeetingId,
      closeActiveMeeting,
      leaveActiveMeeting,
      openActiveMeeting,
      registerLeaveHandler,
    ]
  );

  return (
    <ActiveMeetingContext.Provider value={value}>
      {children}
    </ActiveMeetingContext.Provider>
  );
}

export function useActiveMeeting() {
  const context = useContext(ActiveMeetingContext);
  if (!context) {
    throw new Error("useActiveMeeting must be used inside ActiveMeetingProvider");
  }
  return context;
}
