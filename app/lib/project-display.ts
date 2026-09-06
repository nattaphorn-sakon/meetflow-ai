import { formatMeetingDate } from "@/app/lib/time";

export type ProjectStatusStyle = {
  badge: string;
  progress: string;
  text: string;
  dot: string;
  circle: string;
};

const STATUS_STYLES: Record<string, ProjectStatusStyle> = {
  "In Progress": {
    badge: "bg-blue-100 text-blue-600",
    progress: "bg-blue-600",
    text: "text-blue-600",
    dot: "bg-blue-600",
    circle: "bg-blue-100",
  },
  Planning: {
    badge: "bg-amber-100 text-amber-600",
    progress: "bg-amber-500",
    text: "text-amber-600",
    dot: "bg-amber-500",
    circle: "bg-amber-100",
  },
  "At Risk": {
    badge: "bg-red-100 text-red-600",
    progress: "bg-red-500",
    text: "text-red-600",
    dot: "bg-red-500",
    circle: "bg-red-100",
  },
  Completed: {
    badge: "bg-green-100 text-green-600",
    progress: "bg-green-500",
    text: "text-green-600",
    dot: "bg-green-500",
    circle: "bg-green-100",
  },
};

const FALLBACK_STYLE: ProjectStatusStyle = {
  badge: "bg-gray-100 text-gray-600",
  progress: "bg-gray-500",
  text: "text-gray-600",
  dot: "bg-gray-500",
  circle: "bg-gray-100",
};

export function projectStatusStyle(status?: string | null): ProjectStatusStyle {
  return STATUS_STYLES[status ?? ""] ?? FALLBACK_STYLE;
}

export function formatProjectDue(dueDate?: string | null): string {
  const raw = String(dueDate ?? "").trim();
  if (!raw || raw === "TBD") return "TBD";
  return formatMeetingDate(raw) || raw;
}
