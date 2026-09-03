import type { RowDataPacket } from "mysql2";

import {
  accessParams,
  MEETING_ACCESS,
  PROJECT_ACCESS,
  TASK_ACCESS,
} from "@/lib/access-sql";
import { getPool } from "@/lib/db";
import { asNumber, asSqlDate, asSqlTime } from "@/lib/schema";
import { listReportHistory } from "@/services/report-export.service";

function hoursFromTimes(start: unknown, end: unknown): number {
  const startTime = asSqlTime(start);
  const endTime = asSqlTime(end);
  if (!startTime || !endTime) return 0;
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(":").map(Number);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
    return hours * 60 + minutes;
  };
  const startMinutes = toMinutes(startTime);
  const endMinutes = toMinutes(endTime);
  if (startMinutes == null || endMinutes == null) return 0;
  const diff = endMinutes - startMinutes;
  if (diff <= 0) return 0;
  return diff / 60;
}

function bangkokDateKey(value = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}

function shiftDateKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function lastFourWeekBuckets() {
  const today = bangkokDateKey();
  const [year, month, day] = today.split("-").map(Number);
  const current = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const jsDay = current.getUTCDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const thisMonday = new Date(current);
  thisMonday.setUTCDate(current.getUTCDate() + mondayOffset);
  return [3, 2, 1, 0].map((weeksAgo) => {
    const start = new Date(thisMonday);
    start.setUTCDate(thisMonday.getUTCDate() - weeksAgo * 7);
    const startKey = start.toISOString().slice(0, 10);
    const endKey = shiftDateKey(startKey, 6);
    const week = start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    return { week, startKey, endKey };
  });
}

export function emptyReports() {
  return {
    totalMeetings: 0,
    totalHours: 0,
    participants: 0,
    aiSummaries: 0,
    projectCount: 0,
    meetingTrend: lastFourWeekBuckets().map((item) => ({ week: item.week, count: 0 })),
    taskStatus: { completed: 0, inProgress: 0, todo: 0 },
    downloadHistory: [] as { id?: number; name: string; date: string; size: string }[],
  };
}

export async function getReports(
  userId: number,
  options: { workspaceId?: number; projectId?: number } = {}
) {
  const { workspaceId, projectId } = options;
  const meetingParams = [...accessParams(userId, 4)];
  const taskParams = [...accessParams(userId, 4)];
  const projectParams = [...accessParams(userId, 2)];
  let meetingFilter = "";
  let taskFilter = "";
  let projectFilter = "";
  if (workspaceId) {
    meetingFilter +=
      " AND EXISTS (SELECT 1 FROM projects pws WHERE pws.project_id = m.project_id AND pws.workspace_id = ?)";
    taskFilter +=
      " AND EXISTS (SELECT 1 FROM projects pws WHERE pws.project_id = t.project_id AND pws.workspace_id = ?)";
    projectFilter += " AND p.workspace_id = ?";
    meetingParams.push(workspaceId);
    taskParams.push(workspaceId);
    projectParams.push(workspaceId);
  }
  if (projectId) {
    meetingFilter += " AND m.project_id = ?";
    taskFilter += " AND t.project_id = ?";
    projectFilter += " AND p.project_id = ?";
    meetingParams.push(projectId);
    taskParams.push(projectId);
    projectParams.push(projectId);
  }

  const [meetings] = await getPool().execute<RowDataPacket[]>(
    `SELECT m.meeting_id, m.meeting_date, m.start_time, m.end_time, m.ai_enabled
     FROM meetings m
     WHERE ${MEETING_ACCESS}${meetingFilter}`,
    meetingParams
  );

  const [[participants]] = await getPool().execute<RowDataPacket[]>(
    `SELECT COUNT(DISTINCT mp.user_id) AS total
     FROM meeting_participants mp
     JOIN meetings m ON m.meeting_id = mp.meeting_id
     WHERE ${MEETING_ACCESS}${meetingFilter}`,
    meetingParams
  );

  let aiSummaries = 0;
  try {
    const [[summaries]] = await getPool().execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM meeting_summaries ms
       JOIN meetings m ON m.meeting_id = ms.meeting_id
       WHERE ${MEETING_ACCESS}${meetingFilter}`,
      meetingParams
    );
    aiSummaries = asNumber(summaries?.total);
  } catch {
    aiSummaries = 0;
  }

  const [[tasks]] = await getPool().execute<RowDataPacket[]>(
    `SELECT
        SUM(CASE WHEN LOWER(REPLACE(t.status, ' ', '_')) IN ('todo', 'to_do') THEN 1 ELSE 0 END) AS todo,
        SUM(CASE WHEN LOWER(REPLACE(t.status, ' ', '_')) IN ('in_progress', 'inprogress') THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN LOWER(REPLACE(t.status, ' ', '_')) IN ('done', 'completed') THEN 1 ELSE 0 END) AS completed
     FROM tasks t
     WHERE ${TASK_ACCESS}${taskFilter}`,
    taskParams
  );

  const [[projects]] = await getPool().execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM projects p WHERE ${PROJECT_ACCESS}${projectFilter}`,
    projectParams
  );

  const meetingTrend = lastFourWeekBuckets().map((bucket) => ({
    week: bucket.week,
    count: meetings.filter((row) => {
      const date = asSqlDate(row.meeting_date);
      return date != null && date >= bucket.startKey && date <= bucket.endKey;
    }).length,
  }));

  const totalHours = meetings.reduce(
    (sum, row) => sum + hoursFromTimes(row.start_time, row.end_time),
    0
  );

  const history = await listReportHistory(userId);

  return {
    totalMeetings: meetings.length,
    totalHours: Math.round(totalHours * 10) / 10,
    participants: asNumber(participants?.total),
    aiSummaries,
    projectCount: asNumber(projects?.total),
    meetingTrend,
    taskStatus: {
      completed: asNumber(tasks?.completed),
      inProgress: asNumber(tasks?.in_progress),
      todo: asNumber(tasks?.todo),
    },
    downloadHistory: history.map((item) => ({
      id: item.id,
      name: item.name,
      date: item.date,
      size: item.size,
    })),
  };
}
