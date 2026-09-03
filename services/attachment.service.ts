import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { asNumber, asString, insertRow, type SqlParams } from "@/lib/schema";
import { assertProjectAccess } from "@/services/project.service";
import { assertMeetingAccess } from "@/services/meeting.service";
import { getTaskForUser } from "@/services/task.service";

export async function listAttachments(
  userId: number,
  filters: { related_type?: string; related_id?: number }
) {
  const conditions = ["uploaded_by = ?"];
  const params: SqlParams = [userId];
  if (filters.related_type) {
    conditions.push("related_type = ?");
    params.push(filters.related_type);
  }
  if (filters.related_id) {
    conditions.push("related_id = ?");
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
    related_type: asString(row.related_type),
    related_id: asNumber(row.related_id),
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
  const id = await insertRow("attachments", {
    file_name: input.file_name,
    file_url: input.file_url ?? null,
    mime_type: input.mime_type ?? null,
    file_size: input.file_size ?? null,
    related_type: input.related_type,
    related_id: input.related_id,
    uploaded_by: userId,
  });
  return { attachment_id: id, ...input, uploaded_by: userId };
}

export async function deleteAttachment(id: number, userId: number) {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT attachment_id, uploaded_by FROM attachments WHERE attachment_id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) throw new HttpError(404, "Attachment not found");
  if (asNumber(rows[0].uploaded_by) !== userId) {
    throw new HttpError(403, "You do not have permission to delete this attachment");
  }
  await getPool().execute(`DELETE FROM attachments WHERE attachment_id = ?`, [id]);
}
