export const MeetingDbStatus = {
  SCHEDULED: "scheduled",
  IN_PROGRESS: "in_progress",
  ENDED: "ended",
  CANCELLED: "cancelled",
} as const;

export type MeetingLifecycle = "SCHEDULED" | "IN_PROGRESS" | "ENDED" | "CANCELLED";

export type MeetingListTab = "All" | "Upcoming" | "Live" | "Past";

export type MeetingScheduleInput = {
  status?: string | null;
  date?: string | null;
  time?: string | null;
  duration?: string | null;
  endTime?: string | null;
  meeting_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
};

function statusKey(status: string | null | undefined): string {
  return String(status ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export function meetingLifecycle(
  status: string | null | undefined
): MeetingLifecycle {
  const key = statusKey(status);
  if (key === "cancelled") return "CANCELLED";
  if (key === "in_progress" || key === "inprogress" || key === "live") {
    return "IN_PROGRESS";
  }
  if (key === "ended" || key === "past" || key === "completed" || key === "complete") {
    return "ENDED";
  }
  return "SCHEDULED";
}

export function meetingUiStatusFromRaw(
  status: string | null | undefined
): "Upcoming" | "Past" | "In Progress" | "Cancelled" {
  const life = meetingLifecycle(status);
  if (life === "IN_PROGRESS") return "In Progress";
  if (life === "ENDED") return "Past";
  if (life === "CANCELLED") return "Cancelled";
  return "Upcoming";
}

export function meetingStatusToDb(status: string): string {
  const life = meetingLifecycle(status);
  if (life === "IN_PROGRESS") return MeetingDbStatus.IN_PROGRESS;
  if (life === "ENDED") return MeetingDbStatus.ENDED;
  if (life === "CANCELLED") return MeetingDbStatus.CANCELLED;
  return MeetingDbStatus.SCHEDULED;
}

export function preferMeetingStatus(
  current: string | null | undefined,
  incoming: string | null | undefined
): string {
  if (!incoming) return String(current ?? "scheduled");
  if (!current) return incoming;
  const from = meetingLifecycle(current);
  const next = meetingLifecycle(incoming);
  if (from === "IN_PROGRESS" && next === "SCHEDULED") return current;
  return incoming;
}

export function meetingListTab(
  status: string | null | undefined
): Exclude<MeetingListTab, "All"> | null {
  const life = meetingLifecycle(status);
  if (life === "CANCELLED") return null;
  if (life === "IN_PROGRESS") return "Live";
  if (life === "ENDED") return "Past";
  return "Upcoming";
}

export function meetingListTabWithPresence(
  meeting: MeetingScheduleInput,
  activeParticipantCount: number,
  now = new Date()
): Exclude<MeetingListTab, "All"> | null {
  if (activeParticipantCount > 0) return "Live";
  const life = meetingLifecycle(meeting.status);
  if (life === "CANCELLED") return null;
  if (life === "ENDED") return "Past";
  const scheduleTab = meetingScheduleTab(meeting, now);
  return scheduleTab === "Past" ? "Past" : "Upcoming";
}

function parseClock(value: string): { hours: number; minutes: number } | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}

function parseLocalDateTime(date: string, time: string): Date | null {
  const day = date.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  const clock = parseClock(time);
  if (!day || !clock) return null;
  const year = Number(day[1]);
  if (year < 2000) return null;
  const parsed = new Date(
    year,
    Number(day[2]) - 1,
    Number(day[3]),
    clock.hours,
    clock.minutes,
    0,
    0
  );
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function durationMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const minutes = Number.parseInt(String(value), 10);
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  return minutes;
}

export function meetingScheduleTab(
  meeting: MeetingScheduleInput,
  now = new Date()
): Exclude<MeetingListTab, "All"> | null {
  if (meetingLifecycle(meeting.status) === "CANCELLED") return null;
  const date = meeting.date || meeting.meeting_date || "";
  const startTime = meeting.time || meeting.start_time || "";
  const start = parseLocalDateTime(date, startTime);
  if (!start) return null;
  const endTime = meeting.endTime || meeting.end_time || "";
  let end = endTime ? parseLocalDateTime(date, endTime) : null;
  if (!end) {
    const minutes = durationMinutes(meeting.duration);
    if (minutes) end = new Date(start.getTime() + minutes * 60_000);
  }
  if (!end) return null;
  if (end.getTime() <= start.getTime()) {
    end = new Date(end.getTime() + 24 * 60 * 60_000);
  }
  const ts = now.getTime();
  if (ts < start.getTime()) return "Upcoming";
  if (ts <= end.getTime()) return "Live";
  return "Past";
}
