import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";

const columnCache = new Map<string, Set<string>>();

export async function getTableColumns(table: string): Promise<Set<string>> {
  const cached = columnCache.get(table);
  if (cached) return cached;
  const schema = process.env.DB_NAME || "meetflow_ai";
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
    [schema, table]
  );
  const cols = new Set(rows.map((row) => String(row.COLUMN_NAME)));
  columnCache.set(table, cols);
  return cols;
}

function pickColumn(columns: Set<string>, candidates: string[]): string | null {
  return candidates.find((name) => columns.has(name)) ?? null;
}

async function insertFlexible(
  table: string,
  values: Record<string, unknown>
): Promise<number> {
  const columns = await getTableColumns(table);
  const used: string[] = [];
  const params: unknown[] = [];
  for (const [key, value] of Object.entries(values)) {
    if (!columns.has(key) || value === undefined) continue;
    used.push(key);
    params.push(value);
  }
  if (used.length === 0) {
    throw new Error(`No matching columns to insert into ${table}`);
  }
  const sql = `INSERT INTO ${table} (${used.join(", ")}) VALUES (${used
    .map(() => "?")
    .join(", ")})`;
  const [result] = await getPool().query<ResultSetHeader>(sql, params);
  return Number(result.insertId);
}

export async function getOrCreateWorkspace(input: {
  clientId?: string | number;
  name: string;
  description?: string;
  ownerUserId: number;
}): Promise<number> {
  const columns = await getTableColumns("workspaces");
  const idCol = pickColumn(columns, ["workspace_id", "id"]) || "workspace_id";
  const nameCol = pickColumn(columns, [
    "workspace_name",
    "name",
    "title",
  ]);
  const numericId =
    typeof input.clientId === "number"
      ? input.clientId
      : /^\d+$/.test(String(input.clientId ?? ""))
        ? Number(input.clientId)
        : null;

  if (numericId) {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT ${idCol} AS id FROM workspaces WHERE ${idCol} = ? LIMIT 1`,
      [numericId]
    );
    if (rows[0]) return Number(rows[0].id);
  }

  if (nameCol) {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT ${idCol} AS id FROM workspaces WHERE ${nameCol} = ? LIMIT 1`,
      [input.name]
    );
    if (rows[0]) return Number(rows[0].id);
  }

  const payload: Record<string, unknown> = {
    [idCol]: numericId ?? undefined,
    workspace_name: input.name,
    name: input.name,
    title: input.name,
    description: input.description ?? "",
    owner_id: input.ownerUserId,
    created_by: input.ownerUserId,
    user_id: input.ownerUserId,
    owner: input.ownerUserId,
  };
  const insertId = await insertFlexible("workspaces", payload);
  return insertId || numericId || insertId;
}

export async function getOrCreateProject(input: {
  clientId?: number;
  title: string;
  description?: string;
  workspaceId: number;
  ownerUserId: number;
}): Promise<number> {
  const columns = await getTableColumns("projects");
  const idCol = pickColumn(columns, ["project_id", "id"]) || "project_id";
  const titleCol = pickColumn(columns, ["title", "project_name", "name"]);

  if (input.clientId && input.clientId < 2147483647) {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT ${idCol} AS id FROM projects WHERE ${idCol} = ? LIMIT 1`,
      [input.clientId]
    );
    if (rows[0]) return Number(rows[0].id);
  }

  if (titleCol) {
    const workspaceCol = pickColumn(columns, ["workspace_id"]);
    const sql = workspaceCol
      ? `SELECT ${idCol} AS id FROM projects WHERE ${titleCol} = ? AND ${workspaceCol} = ? LIMIT 1`
      : `SELECT ${idCol} AS id FROM projects WHERE ${titleCol} = ? LIMIT 1`;
    const params = workspaceCol
      ? [input.title, input.workspaceId]
      : [input.title];
    const [rows] = await getPool().query<RowDataPacket[]>(sql, params);
    if (rows[0]) return Number(rows[0].id);
  }

  return insertFlexible("projects", {
    title: input.title,
    project_name: input.title,
    name: input.title,
    description: input.description ?? "",
    workspace_id: input.workspaceId,
    created_by: input.ownerUserId,
    owner_id: input.ownerUserId,
    user_id: input.ownerUserId,
    status: "active",
  });
}

export async function createMeetingRow(input: {
  title: string;
  description?: string;
  date?: string;
  time?: string;
  duration?: string;
  projectId: number | null;
  createdBy: number;
}): Promise<number> {
  const minutes = Number.parseInt(String(input.duration ?? ""), 10);
  return insertFlexible("meetings", {
    title: input.title,
    meeting_title: input.title,
    name: input.title,
    description: input.description ?? "",
    project_id: input.projectId,
    created_by: input.createdBy,
    organizer_id: input.createdBy,
    host_id: input.createdBy,
    user_id: input.createdBy,
    date: input.date || null,
    meeting_date: input.date || null,
    start_date: input.date || null,
    time: input.time || null,
    start_time: input.time || null,
    duration: input.duration || null,
    duration_minutes: Number.isFinite(minutes) ? minutes : null,
    status: "scheduled",
  });
}

export async function workspaceHasMember(
  workspaceId: number,
  userId: number
): Promise<boolean> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT 1 FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
    [workspaceId, userId]
  );
  return Boolean(rows[0]);
}

export async function projectHasMember(
  projectId: number,
  userId: number
): Promise<boolean> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ? LIMIT 1`,
    [projectId, userId]
  );
  return Boolean(rows[0]);
}

export async function addWorkspaceMember(
  workspaceId: number,
  userId: number
): Promise<void> {
  const columns = await getTableColumns("workspace_members");
  const payload: Record<string, unknown> = {
    workspace_id: workspaceId,
    user_id: userId,
    member_role: columns.has("member_role") ? "member" : undefined,
    role: columns.has("role") && !columns.has("member_role") ? "member" : undefined,
    status: columns.has("status") ? "active" : undefined,
  };
  await insertFlexible("workspace_members", payload);
}

export async function addProjectMemberRow(
  projectId: number,
  userId: number
): Promise<void> {
  const columns = await getTableColumns("project_members");
  const payload: Record<string, unknown> = {
    project_id: projectId,
    user_id: userId,
    project_role: columns.has("project_role") ? "member" : undefined,
    role: columns.has("role") && !columns.has("project_role") ? "member" : undefined,
    status: columns.has("status") ? "active" : undefined,
  };
  await insertFlexible("project_members", payload);
}

export async function addMeetingParticipant(
  meetingId: number,
  userId: number
): Promise<void> {
  const columns = await getTableColumns("meeting_participants");
  const payload: Record<string, unknown> = {
    meeting_id: meetingId,
    user_id: userId,
    attendance_status: columns.has("attendance_status") ? "invited" : undefined,
    status: columns.has("status") && !columns.has("attendance_status")
      ? "invited"
      : undefined,
  };
  await insertFlexible("meeting_participants", payload);
}

export async function userExists(userId: number): Promise<boolean> {
  const [rows] = await getPool().query<RowDataPacket[]>(
    `SELECT user_id FROM users WHERE user_id = ? AND status = 'active' LIMIT 1`,
    [userId]
  );
  return Boolean(rows[0]);
}
