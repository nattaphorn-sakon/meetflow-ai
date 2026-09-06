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

export async function ensureWorkspaceOwnershipTransfersTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS workspace_ownership_transfers (
      ownership_transfer_id INT AUTO_INCREMENT PRIMARY KEY,
      workspace_id INT NOT NULL,
      from_user_id INT NOT NULL,
      to_user_id INT NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      responded_at TIMESTAMP NULL,
      INDEX idx_workspace_status (workspace_id, status),
      INDEX idx_to_status (to_user_id, status)
    )
  `);
  invalidateColumnCache("workspace_ownership_transfers");
  await addColumnIfMissing(
    "notifications",
    "ownership_transfer_id",
    "ownership_transfer_id INT NULL"
  );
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
  await addColumnIfMissing(
    "meeting_participants",
    "last_seen_at",
    "last_seen_at DATETIME NULL"
  );
  meetingParticipantPresenceReady = true;
}

let taskStatusReady = false;

export async function ensureTaskStatusColumn() {
  if (taskStatusReady) return;
  const cols = await getColumns("tasks");
  if (cols.size === 0 || !cols.has("status")) {
    taskStatusReady = true;
    return;
  }
  try {
    await getPool().execute(
      `ALTER TABLE tasks MODIFY COLUMN status VARCHAR(32) NULL DEFAULT 'todo'`
    );
    await getPool().execute(
      `UPDATE tasks SET status = CASE
         WHEN LOWER(REPLACE(REPLACE(REPLACE(TRIM(IFNULL(status, '')), ' ', ''), '-', ''), '_', ''))
           IN ('done', 'completed', 'complete') THEN 'done'
         WHEN LOWER(REPLACE(REPLACE(REPLACE(TRIM(IFNULL(status, '')), ' ', ''), '-', ''), '_', ''))
           IN ('inprogress') THEN 'in_progress'
         ELSE 'todo'
       END`
    );
    await getPool().execute(
      `ALTER TABLE tasks MODIFY COLUMN status ENUM('todo', 'in_progress', 'done') NOT NULL DEFAULT 'todo'`
    );
    invalidateColumnCache("tasks");
  } catch {
    // older schemas may not allow enum changes; mapping still normalizes reads/writes
  }
  try {
    await getPool().execute(
      `UPDATE tasks SET due_date = NULL WHERE CAST(due_date AS CHAR) LIKE '0000%'`
    );
  } catch {
    // zero dates may already be disallowed
  }
  taskStatusReady = true;
}

export async function ensureTaskCommentsTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS task_comments (
      comment_id INT AUTO_INCREMENT PRIMARY KEY,
      task_id INT NOT NULL,
      user_id INT NOT NULL,
      body TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_task_comments_task (task_id)
    )
  `);
  invalidateColumnCache("task_comments");
}

let meetingStatusReady = false;
let meetingStatusStorageReady = false;
let meetingNotesReady = false;

export async function ensureMeetingNotesColumn() {
  if (meetingNotesReady) return;
  const cols = await getColumns("meetings");
  if (cols.size === 0) return;
  if (!cols.has("notes")) {
    await addColumnIfMissing("meetings", "notes", "notes LONGTEXT NULL");
  }
  meetingNotesReady = true;
}

async function ensureMeetingStatusStorage() {
  if (meetingStatusStorageReady) return;
  const cols = await getColumns("meetings");
  if (cols.size === 0) return;
  if (!cols.has("status")) {
    await addColumnIfMissing(
      "meetings",
      "status",
      "status VARCHAR(32) NOT NULL DEFAULT 'scheduled'"
    );
  }
  await addColumnIfMissing(
    "meetings",
    "live_started_at",
    "live_started_at DATETIME NULL"
  );
  await addColumnIfMissing(
    "meetings",
    "live_ended_at",
    "live_ended_at DATETIME NULL"
  );
  await getPool().execute(
    `ALTER TABLE meetings
     MODIFY COLUMN status VARCHAR(32) NOT NULL DEFAULT 'scheduled'`
  );
  invalidateColumnCache("meetings");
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
  meetingStatusStorageReady = true;
}

export async function ensureMeetingStatusColumn() {
  await ensureMeetingStatusStorage();
  if (meetingStatusReady) return;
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

export async function ensureMeetingTranscriptsTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS meeting_transcripts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      meeting_id INT NOT NULL,
      user_id INT NOT NULL,
      speaker_name VARCHAR(255) NOT NULL,
      text TEXT NOT NULL,
      started_at TIMESTAMP NULL,
      ended_at TIMESTAMP NULL,
      is_final TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_meeting_created (meeting_id, created_at),
      INDEX idx_meeting_user (meeting_id, user_id)
    )
  `);
  invalidateColumnCache("meeting_transcripts");
}

export async function ensureMeetingSummariesTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS meeting_summaries (
      meeting_summary_id INT AUTO_INCREMENT PRIMARY KEY,
      meeting_id INT NOT NULL,
      transcript LONGTEXT NULL,
      summary LONGTEXT NULL,
      key_points LONGTEXT NULL,
      decisions LONGTEXT NULL,
      session_date DATE NULL,
      generated_at TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL,
      INDEX idx_meeting (meeting_id)
    )
  `);
  invalidateColumnCache("meeting_summaries");
  await addColumnIfMissing(
    "meeting_summaries",
    "session_date",
    "session_date DATE NULL"
  );
  await addColumnIfMissing(
    "meeting_summaries",
    "decisions",
    "decisions LONGTEXT NULL"
  );
  await addColumnIfMissing(
    "meeting_summaries",
    "generated_at",
    "generated_at TIMESTAMP NULL"
  );
  await addColumnIfMissing(
    "meeting_summaries",
    "updated_at",
    "updated_at TIMESTAMP NULL"
  );
  await addColumnIfMissing(
    "meeting_summaries",
    "created_at",
    "created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP"
  );
  await addColumnIfMissing(
    "meeting_summaries",
    "summary_text",
    "summary_text LONGTEXT NULL"
  );
  await getPool().execute(
    `UPDATE meeting_summaries
     SET session_date = DATE(COALESCE(generated_at, updated_at, created_at))
     WHERE session_date IS NULL`
  );

  const [indexRows] = await getPool().execute<RowDataPacket[]>(
    `SELECT INDEX_NAME AS index_name,
            NON_UNIQUE AS non_unique,
            SEQ_IN_INDEX AS sequence_number,
            COLUMN_NAME AS column_name
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'meeting_summaries'
     ORDER BY INDEX_NAME, SEQ_IN_INDEX`
  );
  const indexes = new Map<
    string,
    { unique: boolean; columns: Array<{ sequence: number; name: string }> }
  >();
  for (const row of indexRows) {
    const name = asString(row.index_name);
    if (!name) continue;
    const index = indexes.get(name) ?? {
      unique: asNumber(row.non_unique) === 0,
      columns: [],
    };
    index.columns.push({
      sequence: asNumber(row.sequence_number),
      name: asString(row.column_name),
    });
    indexes.set(name, index);
  }

  const legacyUniqueIndexes: string[] = [];
  let hasSessionUniqueIndex = false;
  for (const [name, index] of indexes) {
    const columns = index.columns
      .sort((left, right) => left.sequence - right.sequence)
      .map((column) => column.name);
    if (
      name !== "PRIMARY" &&
      index.unique &&
      columns.length === 1 &&
      columns[0] === "meeting_id"
    ) {
      legacyUniqueIndexes.push(name);
    }
    if (
      index.unique &&
      columns.length === 2 &&
      columns[0] === "meeting_id" &&
      columns[1] === "session_date"
    ) {
      hasSessionUniqueIndex = true;
    }
  }

  const dropLegacyClauses = legacyUniqueIndexes.map(
    (name) => `DROP INDEX \`${name.replace(/`/g, "``")}\``
  );
  if (!hasSessionUniqueIndex && dropLegacyClauses.length > 0) {
    await getPool().execute(
      `ALTER TABLE meeting_summaries
       ${[
         ...dropLegacyClauses,
         "ADD UNIQUE INDEX uq_meeting_summary_session (meeting_id, session_date)",
       ].join(", ")}`
    );
  } else if (!hasSessionUniqueIndex) {
    await getPool().execute(
      `ALTER TABLE meeting_summaries
       ADD UNIQUE INDEX uq_meeting_summary_session (meeting_id, session_date)`
    );
  } else if (dropLegacyClauses.length > 0) {
    await getPool().execute(
      `ALTER TABLE meeting_summaries ${dropLegacyClauses.join(", ")}`
    );
  }
}

export async function ensureMeetingActionItemsTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS meeting_action_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      meeting_id INT NOT NULL,
      title VARCHAR(500) NOT NULL,
      description TEXT NULL,
      suggested_assignee_name VARCHAR(255) NULL,
      suggested_assignee_user_id INT NULL,
      suggested_due_date DATE NULL,
      converted_task_id INT NULL,
      session_date DATE NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL,
      INDEX idx_meeting (meeting_id),
      INDEX idx_converted_task (converted_task_id)
    )
  `);
  invalidateColumnCache("meeting_action_items");
  await addColumnIfMissing(
    "meeting_action_items",
    "session_date",
    "session_date DATE NULL"
  );
  await getPool().execute(
    `UPDATE meeting_action_items
     SET session_date = DATE(created_at)
     WHERE session_date IS NULL`
  );
}

export async function ensureMeetingMessagesTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS meeting_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      meeting_id INT NOT NULL,
      sender_user_id INT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL,
      INDEX idx_meeting_created (meeting_id, created_at),
      INDEX idx_sender (sender_user_id)
    )
  `);
  invalidateColumnCache("meeting_messages");
}

export async function ensureDirectMessagesTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS direct_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sender_user_id INT NOT NULL,
      recipient_user_id INT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      read_at TIMESTAMP NULL,
      attachment_url VARCHAR(500) NULL,
      attachment_name VARCHAR(255) NULL,
      attachment_type VARCHAR(150) NULL,
      attachment_size BIGINT NULL,
      INDEX idx_sender_recipient_created (sender_user_id, recipient_user_id, created_at),
      INDEX idx_recipient_created (recipient_user_id, created_at)
    )
  `);
  invalidateColumnCache("direct_messages");
  const hadReadAt = (await getColumns("direct_messages")).has("read_at");
  await addColumnIfMissing(
    "direct_messages",
    "read_at",
    "read_at TIMESTAMP NULL"
  );
  await addColumnIfMissing(
    "direct_messages",
    "attachment_url",
    "attachment_url VARCHAR(500) NULL"
  );
  await addColumnIfMissing(
    "direct_messages",
    "attachment_name",
    "attachment_name VARCHAR(255) NULL"
  );
  await addColumnIfMissing(
    "direct_messages",
    "attachment_type",
    "attachment_type VARCHAR(150) NULL"
  );
  await addColumnIfMissing(
    "direct_messages",
    "attachment_size",
    "attachment_size BIGINT NULL"
  );
  if (!hadReadAt) {
    await getPool().execute(
      `UPDATE direct_messages SET read_at = created_at WHERE read_at IS NULL`
    );
  }
  invalidateColumnCache("direct_messages");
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
