import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getPool, type Queryable } from "@/lib/db";

export type SqlParam = string | number | boolean | Date | Buffer | null;
export type SqlParams = SqlParam[];

const columnCache = new Map<string, Set<string>>();

export function invalidateColumnCache(table?: string) {
  if (table) columnCache.delete(table);
  else columnCache.clear();
}

export async function ensureWorkspaceImageColumn() {
  try {
    const cols = await getColumns("workspaces");
    if (!cols.has("image_url")) {
      await getPool().execute(
        `ALTER TABLE workspaces ADD COLUMN image_url VARCHAR(500) NULL`
      );
      invalidateColumnCache("workspaces");
    }
  } catch (error) {
    const code =
      typeof error === "object" && error && "code" in error
        ? String((error as { code?: string }).code)
        : "";
    if (code === "ER_DUP_FIELDNAME") {
      invalidateColumnCache("workspaces");
      return;
    }
    throw error;
  }
}

export async function ensureUsersProfileColumns() {
  try {
    const cols = await getColumns("users");
    if (!cols.has("job_title")) {
      await getPool().execute(
        `ALTER TABLE users ADD COLUMN job_title VARCHAR(150) NULL`
      );
      invalidateColumnCache("users");
    }
    const next = await getColumns("users");
    if (!next.has("timezone")) {
      await getPool().execute(
        `ALTER TABLE users ADD COLUMN timezone VARCHAR(100) NULL DEFAULT 'Asia/Bangkok'`
      );
      invalidateColumnCache("users");
    }
  } catch (error) {
    const code =
      typeof error === "object" && error && "code" in error
        ? String((error as { code?: string }).code)
        : "";
    if (code === "ER_DUP_FIELDNAME") {
      invalidateColumnCache("users");
      return;
    }
    throw error;
  }
}

export async function ensureReportExportsTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS report_exports (
      report_export_id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      workspace_id INT NULL,
      project_id INT NULL,
      report_type VARCHAR(50) NOT NULL,
      file_name VARCHAR(255) NOT NULL,
      filters_json JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function addColumnIfMissing(table: string, column: string, ddl: string) {
  const cols = await getColumns(table);
  if (cols.has(column)) return;
  try {
    await getPool().execute(`ALTER TABLE \`${table}\` ADD COLUMN ${ddl}`);
    invalidateColumnCache(table);
  } catch (error) {
    const code =
      typeof error === "object" && error && "code" in error
        ? String((error as { code?: string }).code)
        : "";
    if (code === "ER_DUP_FIELDNAME") {
      invalidateColumnCache(table);
      return;
    }
    throw error;
  }
}

export async function ensureWorkspaceInvitationsTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS workspace_invitations (
      workspace_invitation_id INT AUTO_INCREMENT PRIMARY KEY,
      workspace_id INT NOT NULL,
      invited_user_id INT NOT NULL,
      invited_by INT NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      responded_at TIMESTAMP NULL,
      INDEX idx_invited_status (invited_user_id, status),
      INDEX idx_workspace_status (workspace_id, status)
    )
  `);
  invalidateColumnCache("workspace_invitations");
}

let meetingParticipantPresenceReady = false;

export async function ensureMeetingParticipantPresenceColumns() {
  if (meetingParticipantPresenceReady) return;
  const cols = await getColumns("meeting_participants");
  if (cols.size === 0) return;
  await addColumnIfMissing(
    "meeting_participants",
    "is_active",
    "is_active TINYINT(1) NOT NULL DEFAULT 0"
  );
  await addColumnIfMissing(
    "meeting_participants",
    "joined_at",
    "joined_at DATETIME NULL"
  );
  meetingParticipantPresenceReady = true;
}

let meetingStatusReady = false;

export async function ensureMeetingStatusColumn() {
  if (meetingStatusReady) return;
  const cols = await getColumns("meetings");
  if (cols.size === 0) return;
  if (!cols.has("status")) {
    await addColumnIfMissing(
      "meetings",
      "status",
      "status VARCHAR(32) NOT NULL DEFAULT 'scheduled'"
    );
  }
  try {
    await getPool().execute(
      `UPDATE meetings
       SET status = 'ended'
       WHERE LOWER(TRIM(status)) IN ('past', 'completed', 'complete')`
    );
    await getPool().execute(
      `UPDATE meetings
       SET status = 'in_progress'
       WHERE LOWER(REPLACE(TRIM(status), ' ', '_')) IN ('in_progress', 'inprogress', 'live')`
    );
    await getPool().execute(
      `UPDATE meetings
       SET status = 'scheduled'
       WHERE LOWER(TRIM(status)) IN ('upcoming', '')
          OR status IS NULL`
    );
  } catch {
    // older schemas may not allow bulk status updates
  }
  meetingStatusReady = true;
}

export async function ensureMeetingCallInvitationsTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS meeting_call_invitations (
      meeting_call_id INT AUTO_INCREMENT PRIMARY KEY,
      meeting_id INT NOT NULL,
      caller_user_id INT NOT NULL,
      callee_user_id INT NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'ringing',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      responded_at TIMESTAMP NULL,
      expires_at TIMESTAMP NULL,
      INDEX idx_callee_status (callee_user_id, status),
      INDEX idx_meeting_status (meeting_id, status)
    )
  `);
  invalidateColumnCache("meeting_call_invitations");
}

export async function ensureNotificationEventColumns() {
  const cols = await getColumns("notifications");
  if (cols.size === 0) return;
  await addColumnIfMissing(
    "notifications",
    "actor_user_id",
    "actor_user_id INT NULL"
  );
  await addColumnIfMissing(
    "notifications",
    "workspace_id",
    "workspace_id INT NULL"
  );
  await addColumnIfMissing(
    "notifications",
    "project_id",
    "project_id INT NULL"
  );
  await addColumnIfMissing(
    "notifications",
    "meeting_id",
    "meeting_id INT NULL"
  );
  await addColumnIfMissing("notifications", "task_id", "task_id INT NULL");
  await addColumnIfMissing(
    "notifications",
    "invitation_id",
    "invitation_id INT NULL"
  );
  await addColumnIfMissing(
    "notifications",
    "event_type",
    "event_type VARCHAR(80) NULL"
  );
  await addColumnIfMissing(
    "notifications",
    "link",
    "link VARCHAR(500) NULL"
  );
  await addColumnIfMissing(
    "notifications",
    "description",
    "description TEXT NULL"
  );
  await widenNotificationTypeColumn();
}

async function widenNotificationTypeColumn() {
  const schema = process.env.DB_NAME || "meetflow_ai";
  const [named] = await getPool().execute<RowDataPacket[]>(
    `SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'notifications'
       AND COLUMN_NAME IN ('notification_type', 'type')`,
    [schema]
  );
  for (const row of named) {
    const column = String(row.COLUMN_NAME);
    const dataType = String(row.DATA_TYPE || "").toLowerCase();
    const maxLen = Number(row.CHARACTER_MAXIMUM_LENGTH || 0);
    if (dataType === "enum" || (dataType === "varchar" && maxLen > 0 && maxLen < 64)) {
      await getPool().execute(
        `ALTER TABLE notifications MODIFY COLUMN \`${column}\` VARCHAR(80) NULL`
      );
      invalidateColumnCache("notifications");
    }
  }
}

export async function getColumns(table: string): Promise<Set<string>> {
  const cached = columnCache.get(table);
  if (cached) return cached;
  const schema = process.env.DB_NAME || "meetflow_ai";
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
    [schema, table]
  );
  const cols = new Set(rows.map((row) => String(row.COLUMN_NAME)));
  columnCache.set(table, cols);
  return cols;
}

export async function pickCol(
  table: string,
  candidates: string[]
): Promise<string | null> {
  const cols = await getColumns(table);
  return candidates.find((name) => cols.has(name)) ?? null;
}

export async function insertRow(
  table: string,
  values: Record<string, unknown>,
  db: Queryable = getPool()
): Promise<number> {
  const columns = await getColumns(table);
  const used: string[] = [];
  const params: SqlParams = [];
  for (const [key, value] of Object.entries(values)) {
    if (!columns.has(key) || value === undefined) continue;
    used.push(`\`${key}\``);
    params.push(value as SqlParam);
  }
  if (used.length === 0) {
    throw new Error(`No matching columns to insert into ${table}`);
  }
  const sql = `INSERT INTO \`${table}\` (${used.join(", ")}) VALUES (${used
    .map(() => "?")
    .join(", ")})`;
  const [result] = await db.execute<ResultSetHeader>(sql, params);
  return Number(result.insertId);
}

export function asNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function asString(value: unknown, fallback = ""): string {
  if (value == null) return fallback;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return fallback;
    return value.toISOString();
  }
  return String(value);
}

export function asSqlDate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const year = value.getUTCFullYear();
    if (year < 2000) return null;
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    const day = String(value.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  const raw = String(value).trim();
  if (!raw || /^today$/i.test(raw) || raw.toLowerCase().includes("invalid")) {
    return null;
  }
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const year = Number(iso[1]);
    if (year < 2000) return null;
    return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }
  return null;
}

export function asSqlTime(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const hours = String(value.getUTCHours()).padStart(2, "0");
    const minutes = String(value.getUTCMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
  }
  const raw = String(value).trim();
  const match = raw.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return raw.includes("GMT") || raw.includes("Invalid") ? null : raw;
  const hours = String(Number(match[1])).padStart(2, "0");
  return `${hours}:${match[2]}`;
}

export function asNullableString(value: unknown): string | null {
  if (value == null || value === "") return null;
  return String(value);
}
