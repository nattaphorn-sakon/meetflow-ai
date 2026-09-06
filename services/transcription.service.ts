import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asNullableString,
  asString,
  ensureMeetingTranscriptsTable,
  insertRow,
} from "@/lib/schema";
import { assertMeetingParticipantOrOrganizer } from "@/services/meeting.service";
import { getPublicUserById } from "@/services/user.service";

export type MeetingTranscriptRecord = {
  id: number;
  meeting_id: number;
  user_id: number;
  speaker_name: string;
  text: string;
  started_at: string | null;
  ended_at: string | null;
  is_final: boolean;
  created_at: string | null;
  profile_image: string | null;
};

function mapTranscript(row: RowDataPacket): MeetingTranscriptRecord {
  return {
    id: asNumber(row.id),
    meeting_id: asNumber(row.meeting_id),
    user_id: asNumber(row.user_id),
    speaker_name: asString(row.speaker_name || row.full_name, "Participant"),
    text: asString(row.text),
    started_at: row.started_at ? asString(row.started_at) : null,
    ended_at: row.ended_at ? asString(row.ended_at) : null,
    is_final: asNumber(row.is_final) !== 0,
    created_at: row.created_at ? asString(row.created_at) : null,
    profile_image: asNullableString(row.profile_image),
  };
}

export async function listMeetingTranscripts(
  meetingId: number,
  userId: number,
  sessionDate?: string
) {
  await ensureMeetingTranscriptsTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const dateFilter = /^\d{4}-\d{2}-\d{2}$/.test(sessionDate ?? "")
    ? sessionDate
    : null;
  const dateClause = dateFilter ? "AND DATE(t.created_at) = ?" : "";
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT t.id, t.meeting_id, t.user_id, t.speaker_name, t.text,
            t.started_at, t.ended_at, t.is_final, t.created_at,
            u.profile_image, u.full_name
     FROM meeting_transcripts t
     LEFT JOIN users u ON u.user_id = t.user_id
     WHERE t.meeting_id = ? AND t.is_final = 1
       ${dateClause}
     ORDER BY t.created_at ASC, t.id ASC`,
    dateFilter ? [meetingId, dateFilter] : [meetingId]
  );
  return rows.map(mapTranscript);
}

export async function saveFinalTranscript(
  meetingId: number,
  userId: number,
  input: { text: string; startedAt?: string | null; endedAt?: string | null }
) {
  await ensureMeetingTranscriptsTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const text = input.text.trim();
  if (!text) throw new HttpError(400, "Transcript text is required");
  const speaker = await getPublicUserById(userId);
  const startedAt = parseStamp(input.startedAt);
  const endedAt = parseStamp(input.endedAt) ?? new Date();
  const id = await insertRow("meeting_transcripts", {
    meeting_id: meetingId,
    user_id: userId,
    speaker_name: speaker.full_name,
    text,
    started_at: startedAt,
    ended_at: endedAt,
    is_final: 1,
  });
  console.log("[STT] saved transcript", { meetingId, userId, id });
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT t.id, t.meeting_id, t.user_id, t.speaker_name, t.text,
            t.started_at, t.ended_at, t.is_final, t.created_at,
            u.profile_image, u.full_name
     FROM meeting_transcripts t
     LEFT JOIN users u ON u.user_id = t.user_id
     WHERE t.id = ?
     LIMIT 1`,
    [id]
  );
  if (!rows[0]) throw new HttpError(500, "Could not load saved transcript");
  return mapTranscript(rows[0]);
}

function parseStamp(value?: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
