import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { asNumber, asSqlDate, asSqlTime, asString, getColumns } from "@/lib/schema";

export const emptyDashboard = {
  totalProjects: 0,
  activeProjects: 0,
  totalMeetings: 0,
  upcomingMeetings: 0,
  totalTasks: 0,
  completedTasks: 0,
  completionRate: 0,
  weeklyActivity: [] as {
    day: string;
    date: string;
    meetings: number;
    tasks: number;
  }[],
  todayMeetings: [] as {
    id: number;
    title: string;
    time: string;
    date: string;
    status: string;
  }[],
  recentMeetings: [] as {
    id: number;
    title: string;
    date: string;
    time: string;
    duration: string;
    people: number;
    status: string;
    ai: boolean;
  }[],
  activities: [] as {
    id: number;
    title: string;
    desc: string;
    time: string;
    type: string;
    link: string;
  }[],
  upcomingDeadlines: [] as {
    id: number;
    title: string;
    dueDate: string;
    progress: number;
    status: string;
  }[],
};

function formatDate(value: unknown): string {
  return asSqlDate(value) ?? "";
}

function formatTime(value: unknown): string {
  return asSqlTime(value) ?? "";
}

const WEEK_DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function currentWeekDays(timeZone = "Asia/Bangkok") {
  const todayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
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

export function emptyWeekActivity(timeZone = "Asia/Bangkok") {
  return currentWeekDays(timeZone).map((item) => ({
    ...item,
    meetings: 0,
    tasks: 0,
  }));
}

function col(cols: Set<string>, ...names: string[]): string | null {
  return names.find((name) => cols.has(name)) ?? null;
}

function qualify(alias: string, name: string) {
  return `\`${alias}\`.\`${name}\``;
}

async function executeSafe<T extends RowDataPacket[]>(
  sql: string,
  params: Array<string | number>
): Promise<T> {
  const [rows] = await getPool().execute<T>(sql, params);
  return rows;
}

function projectAccessSql(projectCols: Set<string>) {
  const workspaceId = col(projectCols, "workspace_id");
  const parts = [
    `EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = p.project_id AND pm.user_id = ?
    )`,
  ];
  if (workspaceId) {
    parts.push(`EXISTS (
      SELECT 1 FROM workspace_members wm
      WHERE wm.workspace_id = ${qualify("p", workspaceId)} AND wm.user_id = ?
    )`);
  }
  return { sql: `(${parts.join(" OR ")})`, params: parts.length };
}

function meetingAccessSql(meetingCols: Set<string>, projectCols: Set<string>) {
  const parts: string[] = [];
  const createdBy = col(meetingCols, "created_by", "organizer_id", "user_id");
  if (createdBy) {
    parts.push(`${qualify("m", createdBy)} = ?`);
  }
  parts.push(`EXISTS (
    SELECT 1 FROM meeting_participants mp
    WHERE mp.meeting_id = m.meeting_id AND mp.user_id = ?
  )`);
  if (meetingCols.has("project_id")) {
    parts.push(`EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = m.project_id AND pm.user_id = ?
    )`);
    if (projectCols.has("workspace_id")) {
      parts.push(`EXISTS (
        SELECT 1 FROM projects p
        JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
        WHERE p.project_id = m.project_id AND wm.user_id = ?
      )`);
    }
  }
  return { sql: `(${parts.join(" OR ")})`, params: parts.length };
}

function taskAccessSql(taskCols: Set<string>, projectCols: Set<string>) {
  const parts: string[] = [];
  const assigned = col(taskCols, "assigned_to", "assignee_id");
  const createdBy = col(taskCols, "created_by", "user_id");
  if (assigned) parts.push(`${qualify("t", assigned)} = ?`);
  if (createdBy && createdBy !== assigned) {
    parts.push(`${qualify("t", createdBy)} = ?`);
  }
  if (taskCols.has("project_id")) {
    parts.push(`EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = t.project_id AND pm.user_id = ?
    )`);
    if (projectCols.has("workspace_id")) {
      parts.push(`EXISTS (
        SELECT 1 FROM projects p
        JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
        WHERE p.project_id = t.project_id AND wm.user_id = ?
      )`);
    }
  }
  if (parts.length === 0) {
    return { sql: "1 = 0", params: 0 };
  }
  return { sql: `(${parts.join(" OR ")})`, params: parts.length };
}

function userParams(userId: number, count: number) {
  return Array.from({ length: count }, () => userId);
}

export async function getDashboard(
  userId: number,
  timeZone = "Asia/Bangkok",
  workspaceId?: number
) {
  const [projectCols, meetingCols, taskCols] = await Promise.all([
    getColumns("projects"),
    getColumns("meetings"),
    getColumns("tasks"),
  ]);

  const projects = projectAccessSql(projectCols);
  const meetings = meetingAccessSql(meetingCols, projectCols);
  const tasks = taskAccessSql(taskCols, projectCols);
  const projectParams = userParams(userId, projects.params);
  const meetingParams = userParams(userId, meetings.params);
  const taskParams = userParams(userId, tasks.params);
  const scoped = workspaceId && workspaceId > 0;
  const projectScope = scoped ? " AND p.workspace_id = ?" : "";
  const meetingScope = scoped
    ? " AND EXISTS (SELECT 1 FROM projects pw WHERE pw.project_id = m.project_id AND pw.workspace_id = ?)"
    : "";
  const taskScope = scoped
    ? " AND EXISTS (SELECT 1 FROM projects pw WHERE pw.project_id = t.project_id AND pw.workspace_id = ?)"
    : "";
  const projectScopeParams = scoped ? [...projectParams, workspaceId] : projectParams;
  const meetingScopeParams = scoped ? [...meetingParams, workspaceId] : meetingParams;
  const taskScopeParams = scoped ? [...taskParams, workspaceId] : taskParams;

  const statusCol = col(projectCols, "status");
  const projectRows = await executeSafe<RowDataPacket[]>(
    `SELECT
        COALESCE(COUNT(*), 0) AS total,
        COALESCE(SUM(CASE WHEN ${
          statusCol
            ? `LOWER(${qualify("p", statusCol)}) IN ('in progress', 'in_progress', 'active')`
            : "0"
        } THEN 1 ELSE 0 END), 0) AS active
     FROM projects p
     WHERE ${projects.sql}${projectScope}`,
    projectScopeParams
  );
  const projectStats = projectRows[0];

  const meetingStatus = col(meetingCols, "status");
  const meetingRows = await executeSafe<RowDataPacket[]>(
    `SELECT
        COALESCE(COUNT(*), 0) AS total,
        COALESCE(SUM(CASE WHEN ${
          meetingStatus
            ? `LOWER(${qualify("m", meetingStatus)}) IN ('upcoming', 'in progress', 'in_progress', 'scheduled')`
            : "0"
        } THEN 1 ELSE 0 END), 0) AS upcoming
     FROM meetings m
     WHERE ${meetings.sql}${meetingScope}`,
    meetingScopeParams
  );
  const meetingStats = meetingRows[0];

  const taskStatus = col(taskCols, "status");
  const taskRows = await executeSafe<RowDataPacket[]>(
    `SELECT
        COALESCE(COUNT(*), 0) AS total,
        COALESCE(SUM(CASE WHEN ${
          taskStatus
            ? `LOWER(REPLACE(${qualify("t", taskStatus)}, ' ', '_')) IN ('done', 'completed')`
            : "0"
        } THEN 1 ELSE 0 END), 0) AS completed
     FROM tasks t
     WHERE ${tasks.sql}${taskScope}`,
    taskScopeParams
  );
  const taskStats = taskRows[0];

  const meetingDateCol = col(meetingCols, "meeting_date", "date");
  const week = currentWeekDays(timeZone || "Asia/Bangkok");
  const weekStart = week[0]?.date;
  const weekEnd = week[6]?.date;
  let weeklyMeetings: RowDataPacket[] = [];
  if (meetingDateCol && weekStart && weekEnd) {
    weeklyMeetings = await executeSafe<RowDataPacket[]>(
      `SELECT DATE(${qualify("m", meetingDateCol)}) AS day, COALESCE(COUNT(*), 0) AS total
       FROM meetings m
       WHERE ${meetings.sql}${meetingScope}
         AND DATE(${qualify("m", meetingDateCol)}) BETWEEN ? AND ?
       GROUP BY DATE(${qualify("m", meetingDateCol)})`,
      [...meetingScopeParams, weekStart, weekEnd]
    );
  }

  const taskDueCol = col(taskCols, "due_date");
  const taskCreatedCol = col(taskCols, "created_at");
  let weeklyTasks: RowDataPacket[] = [];
  if (weekStart && weekEnd && (taskDueCol || taskCreatedCol)) {
    const dueExpr = taskDueCol ? `DATE(${qualify("t", taskDueCol)})` : null;
    const createdExpr = taskCreatedCol
      ? `DATE(${qualify("t", taskCreatedCol)})`
      : null;
    const dueInWeek = dueExpr ? `${dueExpr} BETWEEN ? AND ?` : "0";
    const createdInWeek = createdExpr ? `${createdExpr} BETWEEN ? AND ?` : "0";
    const activityDay =
      dueExpr && createdExpr
        ? `CASE WHEN ${dueInWeek} THEN ${dueExpr} ELSE ${createdExpr} END`
        : dueExpr ?? createdExpr;
    const activityParams = [
      ...(dueExpr ? [weekStart, weekEnd] : []),
      ...(createdExpr ? [weekStart, weekEnd] : []),
      ...(dueExpr && createdExpr ? [weekStart, weekEnd] : []),
    ];
    weeklyTasks = await executeSafe<RowDataPacket[]>(
      `SELECT ${activityDay} AS day, COALESCE(COUNT(*), 0) AS total
       FROM tasks t
       WHERE ${tasks.sql}${taskScope}
         AND (${dueInWeek}${createdExpr ? ` OR ${createdInWeek}` : ""})
       GROUP BY ${activityDay}`,
      [...taskScopeParams, ...activityParams]
    );
  }

  const meetingByDay = new Map(
    weeklyMeetings.map((row) => [formatDate(row.day), asNumber(row.total ?? 0)])
  );
  const taskByDay = new Map(
    weeklyTasks.map((row) => [formatDate(row.day), asNumber(row.total ?? 0)])
  );
  const weeklyActivity = week.map((item) => ({
    day: item.day,
    date: item.date,
    meetings: meetingByDay.get(item.date) ?? 0,
    tasks: taskByDay.get(item.date) ?? 0,
  }));

  const startTimeCol = col(meetingCols, "start_time", "time");
  const titleCol = col(meetingCols, "title", "meeting_title", "name") ?? "title";
  let todayMeetings: RowDataPacket[] = [];
  if (meetingDateCol) {
    const order = startTimeCol
      ? `${qualify("m", startTimeCol)} IS NULL, ${qualify("m", startTimeCol)} ASC`
      : `${qualify("m", meetingDateCol)} ASC`;
    todayMeetings = await executeSafe<RowDataPacket[]>(
      `SELECT m.meeting_id, ${qualify("m", titleCol)} AS title
              ${startTimeCol ? `, ${qualify("m", startTimeCol)} AS start_time` : ""}
              , ${qualify("m", meetingDateCol)} AS meeting_date
              ${meetingStatus ? `, ${qualify("m", meetingStatus)} AS status` : ""}
       FROM meetings m
       WHERE ${meetings.sql}${meetingScope}
         AND DATE(${qualify("m", meetingDateCol)}) = CURDATE()
       ORDER BY ${order}`,
      meetingScopeParams
    );
  }

  const selectRecent = [
    "m.meeting_id",
    `${qualify("m", titleCol)} AS title`,
    meetingDateCol ? `${qualify("m", meetingDateCol)} AS meeting_date` : "NULL AS meeting_date",
    startTimeCol ? `${qualify("m", startTimeCol)} AS start_time` : "NULL AS start_time",
    meetingCols.has("duration") ? "m.duration" : "NULL AS duration",
    meetingStatus ? `${qualify("m", meetingStatus)} AS status` : "NULL AS status",
    col(meetingCols, "ai_enabled", "ai")
      ? `${qualify("m", col(meetingCols, "ai_enabled", "ai") as string)} AS ai_enabled`
      : "NULL AS ai_enabled",
    `(SELECT COALESCE(COUNT(*), 0) FROM meeting_participants mp2 WHERE mp2.meeting_id = m.meeting_id) AS people`,
  ];
  const recentOrder = meetingDateCol
    ? `${qualify("m", meetingDateCol)} DESC, m.meeting_id DESC`
    : "m.meeting_id DESC";
  const recentMeetings = await executeSafe<RowDataPacket[]>(
    `SELECT ${selectRecent.join(", ")}
     FROM meetings m
     WHERE ${meetings.sql}${meetingScope}
     ORDER BY ${recentOrder}
     LIMIT 5`,
    meetingScopeParams
  );

  let activities: RowDataPacket[] = [];
  try {
    const notificationCols = await getColumns("notifications");
    if (notificationCols.has("user_id")) {
      const idCol = col(notificationCols, "notification_id", "id") ?? "notification_id";
      const title = col(notificationCols, "title") ?? "title";
      const desc = col(notificationCols, "description", "body", "message");
      const created = col(notificationCols, "created_at");
      const type = col(notificationCols, "type");
      const link = col(notificationCols, "link");
      const orderCol = created ?? idCol;
      activities = await executeSafe<RowDataPacket[]>(
        `SELECT ${idCol} AS notification_id,
                ${title} AS title
                ${desc ? `, \`${desc}\` AS description` : ", NULL AS description"}
                ${created ? `, \`${created}\` AS created_at` : ", NULL AS created_at"}
                ${type ? `, \`${type}\` AS type` : ", NULL AS type"}
                ${link ? `, \`${link}\` AS link` : ", NULL AS link"}
         FROM notifications
         WHERE user_id = ?
         ORDER BY \`${orderCol}\` DESC
         LIMIT 8`,
        [userId]
      );
    }
  } catch (error) {
    console.error("Dashboard API error:", error);
    activities = [];
  }

  let upcomingDeadlines: RowDataPacket[] = [];
  const dueCol = col(projectCols, "due_date", "deadline");
  const projectTitle = col(projectCols, "title", "project_name", "name") ?? "title";
  const progressCol = col(projectCols, "progress");
  const taskProjectCol = col(taskCols, "project_id");
  const doneTaskExpr = taskStatus
    ? `LOWER(REPLACE(${qualify("t", taskStatus)}, ' ', '_')) IN ('done', 'completed')`
    : "0";
  const storedProgress = progressCol ? qualify("p", progressCol) : "0";
  const progressSelect = taskProjectCol
    ? `COALESCE(ts.task_progress, ${storedProgress}) AS progress`
    : `${storedProgress} AS progress`;
  const progressJoin = taskProjectCol
    ? `LEFT JOIN (
         SELECT ${qualify("t", taskProjectCol)} AS project_id,
                ROUND(100 * SUM(CASE WHEN ${doneTaskExpr} THEN 1 ELSE 0 END) / COUNT(*)) AS task_progress
         FROM tasks t
         GROUP BY ${qualify("t", taskProjectCol)}
       ) ts ON ts.project_id = p.project_id`
    : "";
  if (dueCol) {
    upcomingDeadlines = await executeSafe<RowDataPacket[]>(
      `SELECT p.project_id,
              ${qualify("p", projectTitle)} AS title,
              ${qualify("p", dueCol)} AS due_date,
              ${progressSelect}
              ${statusCol ? `, ${qualify("p", statusCol)} AS status` : ", NULL AS status"}
       FROM projects p
       ${progressJoin}
       WHERE ${projects.sql}${projectScope}
         AND ${qualify("p", dueCol)} IS NOT NULL
         AND DATE(${qualify("p", dueCol)}) >= CURDATE()
       ORDER BY ${qualify("p", dueCol)} ASC
       LIMIT 4`,
      projectScopeParams
    );
  }

  const totalTasks = asNumber(taskStats?.total ?? 0);
  const completedTasks = asNumber(taskStats?.completed ?? 0);

  return {
    totalProjects: asNumber(projectStats?.total ?? 0),
    activeProjects: asNumber(projectStats?.active ?? 0),
    totalMeetings: asNumber(meetingStats?.total ?? 0),
    upcomingMeetings: asNumber(meetingStats?.upcoming ?? 0),
    totalTasks,
    completedTasks,
    completionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
    weeklyActivity,
    todayMeetings: todayMeetings.map((row) => ({
      id: asNumber(row.meeting_id ?? 0),
      title: asString(row.title),
      time: formatTime(row.start_time),
      date: formatDate(row.meeting_date),
      status: asString(row.status),
    })),
    recentMeetings: recentMeetings.map((row) => ({
      id: asNumber(row.meeting_id ?? 0),
      title: asString(row.title),
      date: formatDate(row.meeting_date),
      time: formatTime(row.start_time),
      duration: asString(row.duration),
      people: asNumber(row.people ?? 0),
      status: asString(row.status),
      ai: Boolean(row.ai_enabled),
    })),
    activities: activities.map((row) => ({
      id: asNumber(row.notification_id ?? 0),
      title: asString(row.title),
      desc: asString(row.description),
      time: row.created_at ? String(row.created_at) : "",
      type: asString(row.type, "bell"),
      link: row.link ? String(row.link) : "/notifications",
    })),
    upcomingDeadlines: upcomingDeadlines.map((row) => ({
      id: asNumber(row.project_id ?? 0),
      title: asString(row.title),
      dueDate: formatDate(row.due_date),
      progress: asNumber(row.progress ?? 0),
      status: asString(row.status),
    })),
  };
}
