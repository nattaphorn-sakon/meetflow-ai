import type { NotificationItem, Task } from "@/app/types";
import { formatMeetingDate, formatRelativeTime } from "@/app/lib/time";

const ISO_DATE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;

export function formatEmbeddedDates(text: string): string {
  return text.replace(ISO_DATE, (_, year, month, day) => `${day}/${month}/${year}`);
}

export function activityDescription(
  item: Pick<NotificationItem, "desc" | "taskId">,
  task?: Pick<Task, "dueDate" | "due"> | null
): string {
  let text = item.desc || "";
  const liveDue = task?.dueDate || "";
  const formattedDue = liveDue ? formatMeetingDate(liveDue) : "";
  if (formattedDue) {
    text = text.replace(/\bDue \d{4}-\d{2}-\d{2}\b/g, `Due ${formattedDue}`);
    text = text.replace(/\bDue \d{2}\/\d{2}\/\d{4}\b/g, `Due ${formattedDue}`);
  }
  return formatEmbeddedDates(text);
}

export function activityStamp(value: string): string {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return formatMeetingDate(value);
  }
  return formatRelativeTime(value);
}

export const activityTone: Record<
  string,
  { bg: string; icon: string }
> = {
  recap: { bg: "bg-violet-100", icon: "text-violet-600" },
  summary: { bg: "bg-violet-100", icon: "text-violet-600" },
  task: { bg: "bg-emerald-100", icon: "text-emerald-600" },
  clock: { bg: "bg-amber-100", icon: "text-amber-600" },
  meeting: { bg: "bg-blue-100", icon: "text-blue-600" },
  project: { bg: "bg-indigo-100", icon: "text-indigo-600" },
  workspace: { bg: "bg-slate-100", icon: "text-slate-600" },
  comment: { bg: "bg-sky-100", icon: "text-sky-600" },
  bell: { bg: "bg-gray-100", icon: "text-gray-600" },
};
