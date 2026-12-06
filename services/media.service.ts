
import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import { homedir } from "os";
import path from "path";

import type {
  RowDataPacket,
  ResultSetHeader,
} from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";

// Maximum file size: 100 MB
const MAX_FILE_BYTES = 100 * 1024 * 1024;

const MEDIA_TYPES: Record<
  string,
  { type: "video" | "audio"; mime: string }
> = {
  ".mp4": { type: "video", mime: "video/mp4" },
  ".mov": { type: "video", mime: "video/quicktime" },
  ".webm": { type: "video", mime: "video/webm" },
  ".mp3": { type: "audio", mime: "audio/mpeg" },
  ".wav": { type: "audio", mime: "audio/wav" },
  ".m4a": { type: "audio", mime: "audio/mp4" },
};

// Private storage outside the public web directory
export const MEDIA_STORAGE_DIR = path.join(
  homedir(),
  "meetflow-private",
  "ai-studio"
);

// Check workspace access
export async function assertMediaWorkspaceAccess(
  userId: number,
  workspaceId: number
) {
  if (
    !Number.isInteger(workspaceId) ||
    workspaceId <= 0
  ) {
    throw new HttpError(400, "Invalid workspace.");
  }

  const [rows] = await getPool().execute<RowDataPacket[]>(
    `
    SELECT w.workspace_id
    FROM workspaces w
    WHERE w.workspace_id = ?
      AND (
        w.owner_id = ?
        OR EXISTS (
          SELECT 1
          FROM workspace_members wm
          WHERE wm.workspace_id = w.workspace_id
            AND wm.user_id = ?
        )
      )
    LIMIT 1
    `,
    [workspaceId, userId, userId]
  );

  if (!rows.length) {
    throw new HttpError(
      403,
      "You do not have access to this workspace."
    );
  }
}

// Upload recording
export async function createMediaUpload(
  userId: number,
  workspaceId: number,
  file: File,
  title: string
) {
  await assertMediaWorkspaceAccess(
    userId,
    workspaceId
  );

  if (!file || file.size === 0) {
    throw new HttpError(
      400,
      "Please choose a file."
    );
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new HttpError(
      400,
      "File size must be 100 MB or smaller."
    );
  }

  const originalName = path.basename(file.name);

  if (originalName.length > 255) {
    throw new HttpError(
      400,
      "File name is too long."
    );
  }

  const extension = path
    .extname(originalName)
    .toLowerCase();

  const mediaType = MEDIA_TYPES[extension];

  if (!mediaType) {
    throw new HttpError(
      400,
      "Unsupported media file format."
    );
  }

  const recordingTitle =
    title.trim() ||
    originalName.replace(/\.[^.]+$/, "");

  if (
    !recordingTitle ||
    recordingTitle.length > 200
  ) {
    throw new HttpError(
      400,
      "Recording title must contain 1–200 characters."
    );
  }

  const storedName =
    `${randomUUID()}${extension}`;

  const storedPath = path.join(
    MEDIA_STORAGE_DIR,
    storedName
  );

  await mkdir(MEDIA_STORAGE_DIR, {
    recursive: true,
  });

  await writeFile(
    storedPath,
    Buffer.from(await file.arrayBuffer()),
    { flag: "wx" }
  );

  try {
    const [result] =
      await getPool().execute<ResultSetHeader>(
        `
        INSERT INTO media_uploads (
          workspace_id,
          uploaded_by,
          title,
          file_name,
          file_path,
          file_type,
          mime_type,
          file_size,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'uploaded')
        `,
        [
          workspaceId,
          userId,
          recordingTitle,
          originalName,
          storedName,
          mediaType.type,
          mediaType.mime,
          file.size,
        ]
      );

    return {
      media_id: result.insertId,
      workspace_id: workspaceId,
      uploaded_by: userId,
      title: recordingTitle,
      file_name: originalName,
      file_type: mediaType.type,
      mime_type: mediaType.mime,
      file_size: file.size,
      status: "uploaded",
    };

  } catch (error) {
    await unlink(storedPath).catch(
      () => undefined
    );

    throw error;
  }
}

// Get recording history
export async function listMediaUploads(
  userId: number,
  workspaceId: number
) {
  await assertMediaWorkspaceAccess(
    userId,
    workspaceId
  );

  const [rows] =
    await getPool().execute<RowDataPacket[]>(
      `
      SELECT
        media_id,
        workspace_id,
        uploaded_by,
        title,
        file_name,
        file_type,
        mime_type,
        file_size,
        duration_seconds,
        language,
        status,
        completed_at,
        created_at,
        updated_at
      FROM media_uploads
      WHERE workspace_id = ?
        AND uploaded_by = ?
      ORDER BY created_at DESC, media_id DESC
      `,
      [workspaceId, userId]
    );

  return rows;
}
// Get recording by ID and verify access
export async function getMediaForUser(
  mediaId: number,
  userId: number
) {
  const [rows] =
    await getPool().execute<RowDataPacket[]>(
      `
      SELECT m.*
      FROM media_uploads m
      WHERE m.media_id = ?
        AND m.uploaded_by = ?
        AND EXISTS (
          SELECT 1
          FROM workspaces w
          WHERE w.workspace_id = m.workspace_id
            AND (
              w.owner_id = ?
              OR EXISTS (
                SELECT 1
                FROM workspace_members wm
                WHERE wm.workspace_id = w.workspace_id
                  AND wm.user_id = ?
              )
            )
        )
      LIMIT 1
      `,
      [mediaId, userId, userId, userId]
    );

  if (!rows.length) {
    throw new HttpError(404, "Recording not found.");
  }

  return rows[0];
}

// Get public recording details
export async function getMediaDetails(
  mediaId: number,
  userId: number
) {
  const recording = await getMediaForUser(
    mediaId,
    userId
  );

  return {
    media_id: recording.media_id,
    workspace_id: recording.workspace_id,
    uploaded_by: recording.uploaded_by,
    title: recording.title,
    file_name: recording.file_name,
    file_type: recording.file_type,
    mime_type: recording.mime_type,
    file_size: recording.file_size,
    duration_seconds: recording.duration_seconds,
    language: recording.language,
    status: recording.status,
    created_at: recording.created_at,
    updated_at: recording.updated_at,
    completed_at: recording.completed_at,
    media_url: `/api/ai-studio/${mediaId}/media`,
  };
}