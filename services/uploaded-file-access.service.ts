import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asString,
  ensureDirectMessagesTable,
  ensureWorkspaceImageColumn,
  getColumns,
} from "@/lib/schema";
import { assertMeetingAccess } from "@/services/meeting.service";
import { assertProjectAccess } from "@/services/project.service";
import { getTaskForUser } from "@/services/task.service";
import { assertWorkspaceAccess } from "@/services/workspace.service";

function notFound(): never {
  throw new HttpError(404, "File not found");
}

async function hideForbidden(run: () => Promise<void>) {
  try {
    await run();
  } catch (error) {
    if (error instanceof HttpError && (error.status === 403 || error.status === 404)) {
      notFound();
    }
    throw error;
  }
}

async function assertAttachmentAccess(userId: number, url: string) {
  const columns = await getColumns("attachments");
  if (!columns.has("file_url")) notFound();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM attachments WHERE file_url = ? LIMIT 1`,
    [url]
  );
  const row = rows[0];
  if (!row) notFound();

  const relatedType = asString(row.related_type) ||
    (row.meeting_id ? "meeting" : row.project_id ? "project" : row.task_id ? "task" : "");
  const relatedId =
    asNumber(row.related_id) ||
    asNumber(row.meeting_id || row.project_id || row.task_id);

  if (relatedType === "project" && relatedId) {
    await hideForbidden(() => assertProjectAccess(relatedId, userId));
    return;
  }
  if (relatedType === "meeting" && relatedId) {
    await hideForbidden(() => assertMeetingAccess(relatedId, userId));
    return;
  }
  if (relatedType === "task" && relatedId) {
    await hideForbidden(async () => {
      await getTaskForUser(relatedId, userId);
    });
    return;
  }
  if (asNumber(row.uploaded_by) === userId) return;
  notFound();
}

export async function assertCanReadUploadedFile(
  userId: number,
  parts: string[]
) {
  if (parts.length !== 2) notFound();
  const [root, filename] = parts;
  const url = `/uploads/${root}/${filename}`;

  if (root === "profiles") {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT user_id FROM users WHERE profile_image = ? LIMIT 1`,
      [url]
    );
    if (!rows[0]) notFound();
    return;
  }

  if (root === "workspaces") {
    await ensureWorkspaceImageColumn();
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT workspace_id FROM workspaces WHERE image_url = ? LIMIT 1`,
      [url]
    );
    if (!rows[0]) notFound();
    await hideForbidden(() =>
      assertWorkspaceAccess(asNumber(rows[0].workspace_id), userId)
    );
    return;
  }

  if (root === "direct-messages") {
    await ensureDirectMessagesTable();
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT sender_user_id, recipient_user_id
       FROM direct_messages
       WHERE attachment_url = ?
       LIMIT 1`,
      [url]
    );
    if (!rows[0]) notFound();
    const sender = asNumber(rows[0].sender_user_id);
    const recipient = asNumber(rows[0].recipient_user_id);
    if (userId !== sender && userId !== recipient) notFound();
    return;
  }

  if (root === "attachments") {
    await assertAttachmentAccess(userId, url);
    return;
  }

  notFound();
}
