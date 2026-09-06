"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ActiveMeetingContextValue = {
  activeMeetingId: string | null;
  openActiveMeeting: (meetingId: string) => void;
  closeActiveMeeting: () => void;
};

const ActiveMeetingContext = createContext<ActiveMeetingContextValue | null>(
  null
);

export function ActiveMeetingProvider({ children }: { children: ReactNode }) {
  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(null);

  const openActiveMeeting = useCallback((meetingId: string) => {
    const normalized = String(meetingId).trim();
    if (normalized) setActiveMeetingId(normalized);
  }, []);

  const closeActiveMeeting = useCallback(() => {
    setActiveMeetingId(null);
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

