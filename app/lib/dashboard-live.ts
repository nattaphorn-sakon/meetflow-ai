import type { DashboardDto } from "@/app/lib/api";
import { isoDateOnly } from "@/app/lib/ids";
import { meetingUiStatusFromRaw } from "@/app/lib/meeting-status";
import {
  dateKeyInTimeZone,
  todayKeyInTimeZone,
  weekDaysInTimeZone,
} from "@/app/lib/time";
import type { Meeting, NotificationItem, Project, Task } from "@/app/types";

type LiveDashboardInput = {
  projects: Project[];
  tasks: Task[];
  meetings: Meeting[];
  notifications: NotificationItem[];
  workspaceId?: number;
  timeZone?: string;
};

function dateOnly(value?: string | null): string {
  return isoDateOnly(value) || (value || "").slice(0, 10);
}

function activityDate(value?: string | null, timeZone = "Asia/Bangkok"): string {
  const raw = String(value ?? "").trim();
  if (!raw || raw === "TBD") return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const iso = isoDateOnly(raw);
  if (iso && !raw.includes("T") && raw.length <= 10) return iso;
  return dateKeyInTimeZone(raw, timeZone) || iso;
}

export function buildLiveDashboard({
  projects,
  tasks,
  meetings,
  notifications,
  workspaceId,
  timeZone = "Asia/Bangkok",
}: LiveDashboardInput): DashboardDto {
  const today = todayKeyInTimeZone(timeZone);
  const week = weekDaysInTimeZone(timeZone);
  const weekDates = new Set(week.map((item) => item.date));

  const meetingsByDay = new Map<string, number>();
  const tasksByDay = new Map<string, number>();

  for (const meeting of meetings) {
    const key = dateOnly(meeting.date);
    if (!weekDates.has(key)) continue;
    meetingsByDay.set(key, (meetingsByDay.get(key) ?? 0) + 1);
  }
  for (const task of tasks) {
    const dueKey = activityDate(task.dueDate, timeZone);
    const createdKey = activityDate(task.createdAt, timeZone);
    const key = weekDates.has(dueKey)
      ? dueKey
      : weekDates.has(createdKey)
        ? createdKey
        : "";
    if (!key) continue;
    tasksByDay.set(key, (tasksByDay.get(key) ?? 0) + 1);
  }

  const weeklyActivity = week.map((item) => ({
    day: item.day,
    date: item.date,
    meetings: meetingsByDay.get(item.date) ?? 0,
    tasks: tasksByDay.get(item.date) ?? 0,
  }));

  const todayMeetings = meetings
    .filter((meeting) => dateOnly(meeting.date) === today)
    .map((meeting) => ({
      id: meeting.id,
      title: meeting.title,
      time: meeting.time,
      date: dateOnly(meeting.date),
      status: meeting.status,
    }));

  const recentMeetings = [...meetings]
    .sort((left, right) => {
      const byDate = dateOnly(right.date).localeCompare(dateOnly(left.date));
      if (byDate) return byDate;
      return String(right.time).localeCompare(String(left.time));
    })
    .slice(0, 5)
    .map((meeting) => ({
      id: meeting.id,
      title: meeting.title,
      date: dateOnly(meeting.date),
      time: meeting.time,
      duration: meeting.duration,
      people: meeting.people,
      status: meeting.status,
      ai: meeting.ai,
    }));

  const workspaceNotifications = notifications.filter((item) => {
    if (!workspaceId) return true;
    return !item.workspaceId || item.workspaceId === workspaceId;
  });

  const activities = workspaceNotifications.slice(0, 8).map((item) => ({
    id: Number(item.id) || 0,
    title: item.title,
    desc: item.desc,
    time: item.time,
    type: item.type,
    link: item.link || "/notifications",
    taskId: item.taskId ?? null,
    projectId: item.projectId ?? null,
  }));

  const upcomingDeadlines = [...projects]
    .filter((project) => {
      const due = dateOnly(project.dueDate);
      return due && due !== "TBD" && due >= today;
    })
    .sort((left, right) => dateOnly(left.dueDate).localeCompare(dateOnly(right.dueDate)))
    .slice(0, 4)
    .map((project) => ({
      id: project.id,
      title: project.title,
      dueDate: dateOnly(project.dueDate),
      progress: project.progress,
      status: project.status,
    }));

  const upcomingMeetings = meetings.filter((meeting) => {
    const status = meetingUiStatusFromRaw(meeting.status);
    return status === "Upcoming" || status === "In Progress";
  }).length;
  const completedTasks = tasks.filter((task) => task.status === "Done").length;
  const activeProjects = projects.filter(
    (project) => project.status === "In Progress"
  ).length;

  return {
    totalProjects: projects.length,
    activeProjects,
    totalMeetings: meetings.length,
    upcomingMeetings,
    totalTasks: tasks.length,
    completedTasks,
    completionRate: tasks.length
      ? Math.round((completedTasks / tasks.length) * 100)
      : 0,
    weeklyActivity,
    todayMeetings,
    recentMeetings,
    activities,
    upcomingDeadlines,
  };
}

export function meetingDatesThisMonth(
  meetings: Meeting[],
  timeZone = "Asia/Bangkok"
): Set<number> {
  const today = todayKeyInTimeZone(timeZone);
  const month = today.slice(0, 7);
  const days = new Set<number>();
  for (const meeting of meetings) {
    const key = dateOnly(meeting.date);
    if (!key.startsWith(month)) continue;
    days.add(Number(key.slice(8, 10)));
  }
  return days;
}
