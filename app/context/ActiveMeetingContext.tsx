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

  useEffect(() => {
    prevPathnameRef.current = pathname;
  });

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
    setActiveMeetingId((current) => {
      if (current) leftMeetingIdRef.current = current;
      return null;
    });
  }, []);

  const value = useMemo(
    () => ({ activeMeetingId, openActiveMeeting, closeActiveMeeting }),
    [activeMeetingId, closeActiveMeeting, openActiveMeeting]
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
