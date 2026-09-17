import ExcelJS from "exceljs";
import type { RowDataPacket } from "mysql2";

import { getUsersPresence } from "@/lib/app-presence";
import { getPool } from "@/lib/db";
import { asNumber, asString, pickCol } from "@/lib/schema";
import type { SessionUser } from "@/lib/auth-server";

export const ADMIN_REPORT_TYPES = [
  "users",
  "meetings",
  "tasks",
  "workspaces",
  "projects",
  "summaries",
  "full",
] as const;

export type AdminReportType = (typeof ADMIN_REPORT_TYPES)[number];

export type AdminReportDateRange = {
  type: "all" | "this_month" | "this_year" | "custom";
  start?: string | null;
  end?: string | null;
};

type SheetData = {
  name: string;
  title: string;
  headers: string[];
  rows: Array<Array<string | number>>;
};

function cell(value: unknown) {
  if (value == null || value === "") return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  return text;
}

function dateSql(column: string, range?: AdminReportDateRange): {
  sql: string;
  params: Array<string | number>;
} {
  if (!range || range.type === "all") return { sql: "", params: [] };
  if (range.type === "this_month") {
    return {
      sql: ` AND DATE(${column}) >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`,
      params: [],
    };
  }
  if (range.type === "this_year") {
    return {
      sql: ` AND YEAR(${column}) = YEAR(CURDATE())`,
      params: [],
    };
  }
  const start = range.start?.trim();
  const end = range.end?.trim();
  if (start && end) {
    return { sql: ` AND DATE(${column}) BETWEEN ? AND ?`, params: [start, end] };
  }
  if (start) return { sql: ` AND DATE(${column}) >= ?`, params: [start] };
  if (end) return { sql: ` AND DATE(${column}) <= ?`, params: [end] };
  return { sql: "", params: [] };
}

async function queryRows(sql: string, params: Array<string | number> = []) {
  try {
    const [rows] = await getPool().execute<RowDataPacket[]>(sql, params);
    return rows;
  } catch {
    return [] as RowDataPacket[];
  }
}

export async function getAdminReportSummary() {
  const [users, meetings, tasks, workspaces, projects, summaries] = await Promise.all([
    queryRows(`SELECT COUNT(*) AS total FROM users`),
    queryRows(`SELECT COUNT(*) AS total FROM meetings`),
    queryRows(`SELECT COUNT(*) AS total FROM tasks`),
    queryRows(`SELECT COUNT(*) AS total FROM workspaces`),
    queryRows(`SELECT COUNT(*) AS total FROM projects`),
    queryRows(
      `SELECT COUNT(*) AS total FROM meeting_summaries
       WHERE (summary IS NOT NULL AND TRIM(summary) <> '')
          OR (summary_text IS NOT NULL AND TRIM(summary_text) <> '')`
    ),
  ]);
  return {
    users: asNumber(users[0]?.total),
    meetings: asNumber(meetings[0]?.total),
    tasks: asNumber(tasks[0]?.total),
    workspaces: asNumber(workspaces[0]?.total),
    projects: asNumber(projects[0]?.total),
    summaries: asNumber(summaries[0]?.total),
  };
}

async function usersSheet(): Promise<SheetData> {
  const rows = await queryRows(
    `SELECT user_id, full_name, email, role, status, created_at
     FROM users
     ORDER BY created_at DESC, user_id DESC`
  );
  const presence = await getUsersPresence(rows.map((row) => asNumber(row.user_id)));
  return {
    name: "Users",
    title: "User Report",
    headers: ["Name", "Email", "Role", "Account", "Activity", "Joined"],
    rows: rows.map((row) => {
      const userId = asNumber(row.user_id);
      const banned = asString(row.status, "active").toLowerCase() === "inactive";
      const online = presence.get(userId)?.online ?? false;
      return [
        cell(row.full_name),
        cell(row.email),
        cell(row.role),
        banned ? "Banned" : "Active",
        banned ? "Banned" : online ? "Online" : "Offline",
        cell(row.created_at),
      ];
    }),
  };
}

async function meetingsSheet(range?: AdminReportDateRange): Promise<SheetData> {
  const filter = dateSql("COALESCE(m.meeting_date, DATE(m.created_at))", range);
  const projectName = (await pickCol("projects", ["title", "project_name", "name"])) ?? "title";
  const rows = await queryRows(
    `SELECT m.title, m.meeting_date, m.start_time, m.end_time, m.status, m.ai_enabled,
            m.created_at, p.\`${projectName}\` AS project_name, u.full_name AS created_by
     FROM meetings m
     LEFT JOIN projects p ON p.project_id = m.project_id
     LEFT JOIN users u ON u.user_id = m.created_by
     WHERE 1=1 ${filter.sql}
     ORDER BY COALESCE(m.meeting_date, DATE(m.created_at)) DESC, m.meeting_id DESC`,
    filter.params
  );
  return {
    name: "Meetings",
    title: "Meeting Report",
    headers: ["Title", "Project", "Date", "Start", "End", "Status", "AI", "Created By"],
    rows: rows.map((row) => [
      cell(row.title),
      cell(row.project_name),
      cell(row.meeting_date),
      cell(row.start_time),
      cell(row.end_time),
      cell(row.status),
      Number(row.ai_enabled) ? "Yes" : "No",
      cell(row.created_by),
    ]),
  };
}

async function tasksSheet(): Promise<SheetData> {
  const projectName = (await pickCol("projects", ["title", "project_name", "name"])) ?? "title";
  const rows = await queryRows(
    `SELECT t.task_id, t.title, t.status, t.priority, t.due_date, t.created_at,
            p.\`${projectName}\` AS project_name, a.full_name AS assignee
     FROM tasks t
     LEFT JOIN projects p ON p.project_id = t.project_id
     LEFT JOIN users a ON a.user_id = t.assigned_to
     ORDER BY t.created_at DESC, t.task_id DESC`
  );
  return {
    name: "Tasks",
    title: "Task Report",
    headers: ["Task ID", "Title", "Project", "Assignee", "Status", "Priority", "Due Date"],
    rows: rows.map((row) => [
      asNumber(row.task_id),
      cell(row.title),
      cell(row.project_name),
      cell(row.assignee),
      cell(row.status),
      cell(row.priority),
      cell(row.due_date),
    ]),
  };
}

async function projectsSheet(): Promise<SheetData> {
  const projectName =
    (await pickCol("projects", ["title", "project_name", "name"])) ?? "project_name";
  const workspaceName =
    (await pickCol("workspaces", ["workspace_name", "name", "title"])) ?? "workspace_name";
  const rows = await queryRows(
    `SELECT p.project_id, p.\`${projectName}\` AS project_name, p.status, p.start_date,
            p.due_date, p.created_at, w.\`${workspaceName}\` AS workspace_name,
            u.full_name AS created_by,
            (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.project_id) AS members,
            (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.project_id) AS tasks,
            (SELECT COUNT(*) FROM meetings m WHERE m.project_id = p.project_id) AS meetings
     FROM projects p
     LEFT JOIN workspaces w ON w.workspace_id = p.workspace_id
     LEFT JOIN users u ON u.user_id = p.created_by
     ORDER BY p.created_at DESC, p.project_id DESC`
  );
  return {
    name: "Projects",
    title: "Project Report",
    headers: [
      "Project",
      "Workspace",
      "Status",
      "Start",
      "Due",
      "Members",
      "Tasks",
      "Meetings",
      "Created By",
    ],
    rows: rows.map((row) => [
      cell(row.project_name),
      cell(row.workspace_name),
      cell(row.status),
      cell(row.start_date),
      cell(row.due_date),
      asNumber(row.members),
      asNumber(row.tasks),
      asNumber(row.meetings),
      cell(row.created_by),
    ]),
  };
}

async function workspacesSheet(): Promise<SheetData> {
  const workspaceName =
    (await pickCol("workspaces", ["workspace_name", "name", "title"])) ?? "workspace_name";
  const rows = await queryRows(
    `SELECT w.workspace_id, w.\`${workspaceName}\` AS workspace_name, w.created_at,
            u.full_name AS owner_name,
            (SELECT COUNT(*) FROM workspace_members wm WHERE wm.workspace_id = w.workspace_id) AS members,
            (SELECT COUNT(*) FROM projects p WHERE p.workspace_id = w.workspace_id) AS projects
     FROM workspaces w
     LEFT JOIN users u ON u.user_id = w.owner_id
     ORDER BY w.created_at DESC, w.workspace_id DESC`
  );
  return {
    name: "Workspaces",
    title: "Workspace Report",
    headers: ["Workspace", "Owner", "Members", "Projects", "Created"],
    rows: rows.map((row) => [
      cell(row.workspace_name),
      cell(row.owner_name),
      asNumber(row.members),
      asNumber(row.projects),
      cell(row.created_at),
    ]),
  };
}

async function summariesSheet(range?: AdminReportDateRange): Promise<SheetData> {
  const filter = dateSql("s.generated_at", range);
  const rows = await queryRows(
    `SELECT m.title, COALESCE(NULLIF(TRIM(s.summary), ''), s.summary_text) AS summary,
            s.generated_at
     FROM meeting_summaries s
     LEFT JOIN meetings m ON m.meeting_id = s.meeting_id
     WHERE (
       (s.summary IS NOT NULL AND TRIM(s.summary) <> '')
       OR (s.summary_text IS NOT NULL AND TRIM(s.summary_text) <> '')
     ) ${filter.sql}
     ORDER BY s.generated_at DESC`,
    filter.params
  );
  return {
    name: "AI Summaries",
    title: "AI Summary Report",
    headers: ["Meeting", "Summary", "Generated At"],
    rows: rows.map((row) => [cell(row.title), cell(row.summary), cell(row.generated_at)]),
  };
}

async function buildWorkbook(sheets: SheetData[], generatedBy: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "MeetFlow AI";
  workbook.created = new Date();

  for (const sheet of sheets) {
    const ws = workbook.addWorksheet(sheet.name.slice(0, 31));
    ws.addRow([sheet.title]);
    ws.getRow(1).font = { bold: true, size: 14 };
    ws.addRow([]);
    ws.addRow(["Scope", "System-wide admin report"]);
    ws.addRow(["Generated By", generatedBy]);
    ws.addRow(["Generated At", new Date().toLocaleString("en-GB")]);
    ws.addRow([]);
    const headerRow = ws.addRow(sheet.headers);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF3B5BFF" },
    };
    sheet.rows.forEach((row) => ws.addRow(row));
    const lastRow = Math.max(headerRow.number, headerRow.number + sheet.rows.length);
    ws.autoFilter = {
      from: { row: headerRow.number, column: 1 },
      to: { row: lastRow, column: sheet.headers.length },
    };
    ws.views = [{ state: "frozen", ySplit: headerRow.number }];
    ws.columns.forEach((column, index) => {
      let max = sheet.headers[index]?.length ?? 12;
      column.eachCell?.({ includeEmpty: false }, (excelCell) => {
        max = Math.max(max, String(excelCell.value ?? "").length);
      });
      column.width = Math.min(42, Math.max(14, max + 2));
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function exportAdminReport(
  admin: SessionUser,
  input: { reportType: AdminReportType; dateRange?: AdminReportDateRange }
) {
  const range = input.dateRange;
  const sheets: SheetData[] = [];

  if (input.reportType === "users" || input.reportType === "full") {
    sheets.push(await usersSheet());
  }
  if (input.reportType === "meetings" || input.reportType === "full") {
    sheets.push(await meetingsSheet(range));
  }
  if (input.reportType === "tasks" || input.reportType === "full") {
    sheets.push(await tasksSheet());
  }
  if (input.reportType === "workspaces" || input.reportType === "full") {
    sheets.push(await workspacesSheet());
  }
  if (input.reportType === "projects" || input.reportType === "full") {
    sheets.push(await projectsSheet());
  }
  if (input.reportType === "summaries" || input.reportType === "full") {
    sheets.push(await summariesSheet(range));
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `meetflow-admin-${input.reportType}-${stamp}.xlsx`;
  const buffer = await buildWorkbook(sheets, admin.full_name || admin.email);
  return { buffer, fileName };
}
