"use client";

import { useAuth } from "@/app/context/AuthContext";
import { formatMeetingTime } from "@/app/lib/time";

export function useClockTime() {
  const { user } = useAuth();
  const format = user?.settings?.timeFormat ?? "12h";
  return (time: string) => formatMeetingTime(time, format);
}
