"use client";

import { useEffect } from "react";
import { useParams, usePathname } from "next/navigation";

import { parseRouteId } from "@/app/lib/ids";
import { useActiveMeeting } from "@/app/context/ActiveMeetingContext";

function asRoomId(value: unknown): string {
  const id = Number(String(value ?? "").trim());
  return Number.isInteger(id) && id > 0 ? String(id) : "";
}

export default function MeetingRoomPage() {
  const params = useParams<{ id: string | string[] }>();
  const pathname = usePathname();
  const meetingId = asRoomId(parseRouteId(params.id));
  const { openActiveMeeting } = useActiveMeeting();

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

  return null;
}
