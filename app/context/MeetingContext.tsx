"use client";

import type { ReactNode } from "react";

import { useApp } from "@/app/context/AppContext";

export function MeetingProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useMeetings() {
  const { meetings, addMeeting } = useApp();
  return { meetings, addMeeting };
}
