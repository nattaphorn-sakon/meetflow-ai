import type { TimeFormatPreference } from "@/app/types";
import { DEFAULT_TIMEZONE, resolveIanaTimeZone } from "@/app/lib/timezone";

const CLOCK_RE = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i;

export function formatNotificationStamp(value: string, timeZone = DEFAULT_TIMEZONE): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", {
    timeZone: resolveIanaTimeZone(timeZone),
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatMeetingTime(
  value: string,
  format: TimeFormatPreference = "12h"
): string {
  const trimmed = value.trim();
  const match = trimmed.match(CLOCK_RE);
  if (!match) return value;

  let hours = Number(match[1]);
  const minutes = match[2];
  const meridiem = match[3]?.toUpperCase();

  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;

  if (format === "24h") {
    return `${String(hours).padStart(2, "0")}:${minutes}`;
  }

  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${suffix}`;
}

function offsetMinutesAt(utcMs: number, timeZone: string): number {
  const utcDate = new Date(utcMs);
  const tzDate = new Date(
    utcDate.toLocaleString("en-US", { timeZone: resolveIanaTimeZone(timeZone) })
  );
  const utcAsLocal = new Date(
    utcDate.toLocaleString("en-US", { timeZone: "UTC" })
  );
  return (tzDate.getTime() - utcAsLocal.getTime()) / 60_000;
}

export function meetingStartMs(
  date: string,
  time: string,
  timeZone = DEFAULT_TIMEZONE
): number | null {
  const day = date.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!day) return null;
  const clock = time.trim().match(/^(\d{1,2}):(\d{2})/);
  const hours = clock ? Number(clock[1]) : 0;
  const minutes = clock ? Number(clock[2]) : 0;
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  const year = Number(day[1]);
  const month = Number(day[2]);
  const dayNum = Number(day[3]);
  const zone = resolveIanaTimeZone(timeZone);
  let utc = Date.UTC(year, month - 1, dayNum, hours, minutes, 0);
  for (let i = 0; i < 2; i += 1) {
    const offset = offsetMinutesAt(utc, zone);
    utc = Date.UTC(year, month - 1, dayNum, hours, minutes, 0) - offset * 60_000;
  }
  return Number.isNaN(utc) ? null : utc;
}

export function isMeetingPast(
  date: string,
  time: string,
  duration?: string,
  now = Date.now(),
  timeZone = DEFAULT_TIMEZONE
): boolean {
  const start = meetingStartMs(date, time, timeZone);
  if (start == null) return false;
  const minutes = Number.parseInt(String(duration ?? ""), 10);
  const end = Number.isFinite(minutes) ? start + minutes * 60_000 : start;
  return end < now;
}

export function formatMeetingDate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || /^today$/i.test(trimmed) || /invalid date/i.test(trimmed)) {
    return "";
  }
  const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = iso
    ? new Date(`${iso[1]}-${iso[2]}-${iso[3]}T12:00:00`)
    : new Date(trimmed);
  if (Number.isNaN(date.getTime()) || date.getFullYear() < 2000) return "";
  return [
    String(date.getDate()).padStart(2, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    date.getFullYear(),
  ].join("/");
}

const WEEK_DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function todayKeyInTimeZone(timeZone = DEFAULT_TIMEZONE): string {
  return dateKeyInTimeZone(new Date().toISOString(), timeZone);
}

export function weekDaysInTimeZone(timeZone = DEFAULT_TIMEZONE) {
  const todayKey = todayKeyInTimeZone(timeZone);
  const [year, month, day] = todayKey.split("-").map(Number);
  const today = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const jsDay = today.getUTCDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(today);
  monday.setUTCDate(today.getUTCDate() + mondayOffset);
  return WEEK_DAY_LABELS.map((label, index) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + index);
    return {
      day: label,
      date: date.toISOString().slice(0, 10),
    };
  });
}

export function dateKeyInTimeZone(
  value: string,
  timeZone = DEFAULT_TIMEZONE
): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: resolveIanaTimeZone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: "year" | "month" | "day") =>
    parts.find((item) => item.type === type)?.value ?? "";
  const year = part("year");
  const month = part("month");
  const day = part("day");
  return year && month && day ? `${year}-${month}-${day}` : "";
}

export function formatRelativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const diff = Date.now() - date.getTime();
  const minutes = Math.max(0, Math.floor(diff / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatNotificationStamp(value);
}

export function formatMeetingEndedTime(
  value: string,
  now = Date.now(),
  timeZone = DEFAULT_TIMEZONE
): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const elapsedMs = Math.max(0, now - date.getTime());
  const minutes = Math.floor(elapsedMs / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) {
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days} ${days === 1 ? "day" : "days"} ago`;
  }
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  }

  return date.toLocaleDateString("en-GB", {
    timeZone: resolveIanaTimeZone(timeZone),
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatLiveElapsedTime(value: string, now = Date.now()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const elapsedMs = Math.max(0, now - date.getTime());
  const minutes = Math.floor(elapsedMs / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) {
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }

  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"}`;
}
