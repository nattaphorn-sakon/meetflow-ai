
import { execFile } from "child_process";
import { promisify } from "util";
import { stat } from "fs/promises";
import path from "path";
import { z } from "zod";

import type {
  RowDataPacket,
  ResultSetHeader,
} from "mysql2";

import {
  getPool,
  withTransaction,
} from "@/lib/db";

import { HttpError } from "@/lib/http";

import {
  getMediaForUser,
  getMediaDetails,
  MEDIA_STORAGE_DIR,
} from "./media.service";

import {
  extractMediaAudio,
} from "./media-processing.service";

const execFileAsync = promisify(execFile);

const PYTHON_PATH =
  process.env.AI_STUDIO_PYTHON ||
  path.join(
    process.cwd(),
    ".venv",
    "Scripts",
    "python.exe"
  );

const SCRIPT_PATH = path.join(
  process.cwd(),
  "scripts",
  "transcribe.py"
);

const transcriptionSchema = z.object({
  success: z.literal(true),

  language: z.string().min(1).max(20),

  language_probability: z.number().optional(),

  duration_seconds: z.number().positive(),

  processing_time_seconds: z.number().nonnegative(),

  transcript: z.string(),

  segments: z.array(
    z.object({
      segment_order: z.number().int().positive(),
      start_seconds: z.number().nonnegative(),
      end_seconds: z.number().nonnegative(),
      text: z.string().min(1),
    })
  ),
});

async function readTranscript(mediaId: number) {
  const [rows] =
    await getPool().execute<RowDataPacket[]>(
      `
      SELECT
        segment_order,
        speaker_name,
        start_seconds,
        end_seconds,
        text
      FROM media_transcripts
      WHERE media_id = ?
      ORDER BY segment_order ASC
      `,
      [mediaId]
    );

  const segments = rows.map((row) => ({
    segment_order: Number(row.segment_order),

    speaker_name: row.speaker_name,

    start_seconds:
      row.start_seconds === null
        ? null
        : Number(row.start_seconds),

    end_seconds:
      row.end_seconds === null
        ? null
        : Number(row.end_seconds),

    text: String(row.text),
  }));

  return {
    transcript: segments
      .map((segment) => segment.text)
      .join("\n"),

    segments,
  };
}

// Read recording and saved transcript
export async function getRecordingWithTranscript(
  mediaId: number,
  userId: number
) {
  const recording = await getMediaDetails(
    mediaId,
    userId
  );

  const transcript = await readTranscript(
    mediaId
  );

  return {
    ...recording,
    ...transcript,
  };
}

// Main transcription process
export async function transcribeMedia(
  mediaId: number,
  userId: number
) {
  const original = await getMediaForUser(
    mediaId,
    userId
  );

  // Reuse completed transcription
  if (original.status === "completed") {
    const saved =
      await getRecordingWithTranscript(
        mediaId,
        userId
      );

    if (!saved.transcript) {
      throw new HttpError(
        409,
        "Saved transcript is missing."
      );
    }

    return {
      ...saved,
      audio_ready: true,
    };
  }

  if (original.status === "processing") {
    throw new HttpError(
      409,
      "Recording is already being processed."
    );
  }

  // Check Python environment
  const pythonStats = await stat(PYTHON_PATH)
    .catch(() => null);

  if (!pythonStats?.isFile()) {
    throw new HttpError(
      503,
      "Python environment is not installed."
    );
  }

  const scriptStats = await stat(SCRIPT_PATH)
    .catch(() => null);

  if (!scriptStats?.isFile()) {
    throw new HttpError(
      503,
      "Transcription script was not found."
    );
  }

  // Extract or reuse WAV audio
  await extractMediaAudio(
    mediaId,
    userId
  );

  const recording = await getMediaForUser(
    mediaId,
    userId
  );

  const audioName = String(
    recording.audio_path || ""
  );

  if (
    !/^[a-f0-9-]{36}\.wav$/i.test(audioName)
  ) {
    throw new HttpError(
      400,
      "Extracted audio is not available."
    );
  }

  const audioPath = path.join(
    MEDIA_STORAGE_DIR,
    audioName
  );

  const audioStats = await stat(audioPath)
    .catch(() => null);

  if (
    !audioStats?.isFile() ||
    audioStats.size <= 44
  ) {
    throw new HttpError(
      404,
      "Audio file was not found."
    );
  }

  // Prevent duplicate processing
  const [claim] =
    await getPool().execute<ResultSetHeader>(
      `
      UPDATE media_uploads
      SET
        status = 'processing',
        error_message = NULL
      WHERE media_id = ?
        AND uploaded_by = ?
        AND status IN ('uploaded', 'failed')
      `,
      [mediaId, userId]
    );

  if (claim.affectedRows !== 1) {
    throw new HttpError(
      409,
      "Recording is not available for transcription."
    );
  }

  let processingTime = 0;

  try {
    // Run Faster-Whisper locally
    const { stdout } = await execFileAsync(
      PYTHON_PATH,
      [
        "-X",
        "utf8",
        SCRIPT_PATH,
        audioPath,
      ],
      {
        windowsHide: true,

        encoding: "utf8",

        timeout: 30 * 60 * 1000,

        maxBuffer: 16 * 1024 * 1024,

        cwd: process.cwd(),
      }
    );

    let raw: unknown;

    try {
      raw = JSON.parse(stdout.trim());
    } catch {
      throw new HttpError(
        502,
        "Invalid transcription output."
      );
    }

    const parsed =
      transcriptionSchema.safeParse(raw);

    if (!parsed.success) {
      throw new HttpError(
        502,
        "Invalid transcription response."
      );
    }

    const result = parsed.data;

    if (
      !result.transcript.trim() ||
      result.segments.length === 0
    ) {
      throw new HttpError(
        422,
        "No intelligible speech was detected."
      );
    }

    if (
      result.segments.some(
        (segment) =>
          segment.end_seconds <
          segment.start_seconds
      )
    ) {
      throw new HttpError(
        502,
        "Invalid transcript timestamps."
      );
    }

    processingTime =
      result.processing_time_seconds;

    // Save transcript and timestamps
    await withTransaction(async (conn) => {
      const [updated] =
        await conn.execute<ResultSetHeader>(
          `
          UPDATE media_uploads
          SET
            language = ?,
            duration_seconds = ?,
            status = 'completed',
            completed_at = NOW(),
            error_message = NULL
          WHERE media_id = ?
            AND uploaded_by = ?
            AND status = 'processing'
          `,
          [
            result.language,
            result.duration_seconds,
            mediaId,
            userId,
          ]
        );

      if (updated.affectedRows !== 1) {
        throw new HttpError(
          409,
          "Recording status changed."
        );
      }

      await conn.execute(
        `
        DELETE FROM media_transcripts
        WHERE media_id = ?
        `,
        [mediaId]
      );

      for (const segment of result.segments) {
        await conn.execute(
          `
          INSERT INTO media_transcripts (
            media_id,
            segment_order,
            speaker_name,
            text,
            start_seconds,
            end_seconds
          )
          VALUES (?, ?, NULL, ?, ?, ?)
          `,
          [
            mediaId,
            segment.segment_order,
            segment.text,
            segment.start_seconds,
            segment.end_seconds,
          ]
        );
      }
    });

  } catch (error) {
    const message =
      error instanceof HttpError
        ? error.message
        : "Faster-Whisper could not complete the transcription.";

    await getPool().execute(
      `
      UPDATE media_uploads
      SET
        status = 'failed',
        error_message = ?
      WHERE media_id = ?
        AND uploaded_by = ?
        AND status = 'processing'
      `,
      [
        message,
        mediaId,
        userId,
      ]
    );

    if (error instanceof HttpError) {
      throw error;
    }

    console.error(
      "[AI Studio] Transcription process failed."
    );

    throw new HttpError(
      500,
      message
    );
  }

  const saved =
    await getRecordingWithTranscript(
      mediaId,
      userId
    );

  return {
    ...saved,
    audio_ready: true,
    processing_time_seconds: processingTime,
  };
}
