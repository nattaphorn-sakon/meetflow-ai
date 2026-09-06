import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asString,
  getColumns,
  insertRow,
  type SqlParam,
  type SqlParams,
} from "@/lib/schema";
import { assertProjectAccess } from "@/services/project.service";
import { assertMeetingAccess } from "@/services/meeting.service";
import { getTaskForUser } from "@/services/task.service";

export async function listAttachments(
  userId: number,
  filters: { related_type?: string; related_id?: number }
) {
  const columns = await getColumns("attachments");
  const usesGenericRelation =
    columns.has("related_type") && columns.has("related_id");
  const conditions: string[] = [];
  const params: SqlParams = [];
  if (filters.related_type && filters.related_id) {
    if (filters.related_type === "project") {
      await assertProjectAccess(filters.related_id, userId);
    } else if (filters.related_type === "meeting") {
      await assertMeetingAccess(filters.related_id, userId);
    } else if (filters.related_type === "task") {
      await getTaskForUser(filters.related_id, userId);
    } else {
      throw new HttpError(400, "Invalid attachment type");
    }
  } else {
    conditions.push("uploaded_by = ?");
    params.push(userId);
  }
  if (filters.related_type) {
    if (usesGenericRelation) {
      conditions.push("related_type = ?");
      params.push(filters.related_type);
    }
  }
  if (filters.related_id) {
    const relationColumn = usesGenericRelation
      ? "related_id"
      : `${filters.related_type}_id`;
    if (!/^(related|project|meeting|task)_id$/.test(relationColumn)) {
      throw new HttpError(400, "Invalid attachment type");
    }
    conditions.push(`\`${relationColumn}\` = ?`);
    params.push(filters.related_id);
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM attachments WHERE ${conditions.join(" AND ")} ORDER BY attachment_id DESC`,
    params
  );
  return rows.map((row) => ({
    attachment_id: asNumber(row.attachment_id ?? row.id),
    file_name: asString(row.file_name ?? row.filename),
    file_url: row.file_url ? asString(row.file_url) : null,
    mime_type: row.mime_type
      ? asString(row.mime_type)
      : row.file_type
        ? asString(row.file_type)
        : null,
    file_size: row.file_size == null ? null : asNumber(row.file_size),
    related_type:
      asString(row.related_type) ||
      (row.meeting_id ? "meeting" : row.project_id ? "project" : "task"),
    related_id:
      asNumber(row.related_id) ||
      asNumber(row.meeting_id || row.project_id || row.task_id),
    uploaded_by: asNumber(row.uploaded_by),
  }));
}

export async function createAttachment(
  userId: number,
  input: {
    file_name: string;
    file_url?: string | null;
    mime_type?: string | null;
    file_size?: number | null;
    related_type: "project" | "meeting" | "task";
    related_id: number;
  }
) {
  if (input.related_type === "project") {
    await assertProjectAccess(input.related_id, userId);
  } else if (input.related_type === "meeting") {
    await assertMeetingAccess(input.related_id, userId);
  } else {
    await getTaskForUser(input.related_id, userId);
  }
  const columns = await getColumns("attachments");
  const usesGenericRelation =
    columns.has("related_type") && columns.has("related_id");
  const values: Record<string, SqlParam> = {
    file_name: input.file_name,
    file_url: input.file_url ?? null,
    uploaded_by: userId,
  };
  if (columns.has("mime_type")) {
    values.mime_type = input.mime_type ?? null;
  } else if (columns.has("file_type")) {
    values.file_type = input.mime_type ?? null;
  }
  if (columns.has("file_size")) {
    values.file_size = input.file_size ?? null;
  }
  if (usesGenericRelation) {
    values.related_type = input.related_type;
    values.related_id = input.related_id;
  } else {
    values[`${input.related_type}_id`] = input.related_id;
  }
  const id = await insertRow("attachments", values);
  return { attachment_id: id, ...input, uploaded_by: userId };
}

export async function deleteAttachment(id: number, userId: number) {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT attachment_id, uploaded_by, file_url
     FROM attachments WHERE attachment_id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) throw new HttpError(404, "Attachment not found");
  if (asNumber(rows[0].uploaded_by) !== userId) {
    throw new HttpError(403, "You do not have permission to delete this attachment");
  }
  await getPool().execute(`DELETE FROM attachments WHERE attachment_id = ?`, [id]);
  return { file_url: rows[0].file_url ? asString(rows[0].file_url) : null };
}
