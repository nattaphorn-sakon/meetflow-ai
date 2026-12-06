
import { execFile } from "child_process";
import { promisify } from "util";
import { randomUUID } from "crypto";
import { stat, unlink } from "fs/promises";
import path from "path";

import type { ResultSetHeader } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";

import {
  getMediaForUser,
  MEDIA_STORAGE_DIR,
} from "./media.service";

const execFileAsync = promisify(execFile);

const MAX_DURATION_SECONDS = 60 * 60;

const INPUT_FORMATS: Record<string, string> = {
  ".mp4": "mov",
  ".mov": "mov",
  ".webm": "matroska",
  ".mp3": "mp3",
  ".wav": "wav",
  ".m4a": "mov",
};

// Execute FFmpeg or FFprobe
async function runMediaCommand(
  executable: string,
  args: string[]
) {
  return execFileAsync(executable, args, {
    windowsHide: true,
    encoding: "utf8",
    timeout: 120000,
    maxBuffer: 1024 * 1024,
  });
}

// Read media information using FFprobe
async function inspectMedia(
  inputPath: string,
  inputFormat: string
) {
  const { stdout } = await runMediaCommand(
    "ffprobe",
    [
      "-v", "error",
      "-protocol_whitelist", "file",
      "-f", inputFormat,
      "-show_entries",
      "format=duration:stream=codec_type",
      "-of", "json",
      inputPath,
    ]
  );

  const info = JSON.parse(stdout);

  const duration = Number(
    info.format?.duration
  );

  const hasAudio = Array.isArray(info.streams)
    && info.streams.some(
      (stream: { codec_type: string }) =>
        stream.codec_type === "audio"
    );

  if (!hasAudio) {
    throw new HttpError(
      400,
      "This recording does not contain an audio track."
    );
  }

  if (
    !Number.isFinite(duration) ||
    duration <= 0
  ) {
    throw new HttpError(
      400,
      "Unable to detect recording duration."
    );
  }

  if (duration > MAX_DURATION_SECONDS) {
    throw new HttpError(
      400,
      "Recording duration must be 60 minutes or shorter."
    );
  }

  return duration;
}

// Extract audio from uploaded media
export async function extractMediaAudio(
  mediaId: number,
  userId: number
) {
  // Verify recording ownership and workspace access
  const recording = await getMediaForUser(
    mediaId,
    userId
  );

  if (recording.status === "processing") {
    throw new HttpError(
      409,
      "This recording is already being processed."
    );
  }

  const storedName = String(
    recording.file_path
  );

  // Validate stored file name
  if (
    !/^[a-f0-9-]{36}\.(mp4|mov|webm|mp3|wav|m4a)$/i.test(
      storedName
    )
  ) {
    throw new HttpError(
      400,
      "Invalid recording file path."
    );
  }

  const inputPath = path.join(
    MEDIA_STORAGE_DIR,
    storedName
  );

  const extension = path
    .extname(storedName)
    .toLowerCase();

  const inputFormat = INPUT_FORMATS[extension];

  if (!inputFormat) {
    throw new HttpError(
      400,
      "Unsupported recording format."
    );
  }

  const inputStats = await stat(inputPath).catch(
    () => null
  );

  if (!inputStats?.isFile()) {
    throw new HttpError(
      404,
      "Original recording file not found."
    );
  }

  // Reuse existing extracted audio when available
  const existingAudio = String(
    recording.audio_path || ""
  );

  if (
    /^[a-f0-9-]{36}\.wav$/i.test(existingAudio) &&
    Number(recording.duration_seconds) > 0
  ) {
    const existingPath = path.join(
      MEDIA_STORAGE_DIR,
      existingAudio
    );

    const existingStats = await stat(
      existingPath
    ).catch(() => null);

    if (
      existingStats?.isFile() &&
      existingStats.size > 0
    ) {
      return {
        media_id: mediaId,
        audio_ready: true,
        duration_seconds: Number(
          recording.duration_seconds
        ),
        status: recording.status,
      };
    }
  }

  // Prevent duplicate processing
  const [claim] =
    await getPool().execute<ResultSetHeader>(
      `
      UPDATE media_uploads
      SET
        status = 'processing',
        error_message = NULL,
        audio_path = NULL
      WHERE media_id = ?
        AND uploaded_by = ?
        AND status IN ('uploaded', 'failed')
      `,
      [mediaId, userId]
    );

  if (claim.affectedRows !== 1) {
    throw new HttpError(
      409,
      "Recording is not available for audio extraction."
    );
  }

  const audioName = `${randomUUID()}.wav`;

  const audioPath = path.join(
    MEDIA_STORAGE_DIR,
    audioName
  );

  try {
    // Get original media duration
    const duration = await inspectMedia(
      inputPath,
      inputFormat
    );

    // Convert media to WAV, 16 kHz, mono
    await runMediaCommand("ffmpeg", [
      "-hide_banner",
      "-loglevel", "error",
      "-nostdin",
      "-n",

      "-protocol_whitelist", "file",
      "-f", inputFormat,
      "-i", inputPath,

      "-map", "0:a:0",

      "-vn",
      "-sn",
      "-dn",

      "-ac", "1",
      "-ar", "16000",

      "-c:a", "pcm_s16le",

      "-t", String(MAX_DURATION_SECONDS + 1),

      "-f", "wav",

      audioPath,
    ]);

    // Verify extracted audio exists
    const audioStats = await stat(audioPath);

    if (
      !audioStats.isFile() ||
      audioStats.size <= 44
    ) {
      throw new HttpError(
        500,
        "Audio extraction produced an empty file."
      );
    }

    if (
      audioStats.size >
      MAX_DURATION_SECONDS * 32000 + 4096
    ) {
      throw new HttpError(
        400,
        "Extracted audio exceeds the duration limit."
      );
    }

    // Save extracted audio information
    await getPool().execute(
      `
      UPDATE media_uploads
      SET
        audio_path = ?,
        duration_seconds = ?,
        status = 'uploaded',
        error_message = NULL
      WHERE media_id = ?
        AND uploaded_by = ?
        AND status = 'processing'
      `,
      [
        audioName,
        duration.toFixed(3),
        mediaId,
        userId,
      ]
    );

    return {
      media_id: mediaId,
      audio_ready: true,
      duration_seconds: Number(
        duration.toFixed(3)
      ),
      audio_size: audioStats.size,
      status: "uploaded",
    };

  } catch (error) {
    // Remove incomplete audio file
    await unlink(audioPath).catch(
      () => undefined
    );

    const message =
      error instanceof HttpError
        ? error.message
        : "Unable to extract audio from recording.";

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
      [message, mediaId, userId]
    );

    if (error instanceof HttpError) {
      throw error;
    }

    throw new HttpError(500, message);
  }
}
