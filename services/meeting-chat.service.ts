import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asNullableString,
  asString,
  ensureMeetingMessagesTable,
  insertRow,
} from "@/lib/schema";
import { assertMeetingParticipantOrOrganizer } from "@/services/meeting.service";
import { getPublicUserById } from "@/services/user.service";

export type MeetingChatMessageRecord = {
  id: number;
  meetingId: number;
  message: string;
  createdAt: string;
  sender: {
    id: number;
    name: string;
    avatar: string | null;
  };
};

const MAX_MESSAGE_LENGTH = 2000;

function stamp(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  const raw = String(value || "").trim();
  if (!raw) return new Date().toISOString();
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function mapMessage(
  row: RowDataPacket,
  sender: { id: number; name: string; avatar: string | null }
): MeetingChatMessageRecord {
  return {
    id: asNumber(row.id),
    meetingId: asNumber(row.meeting_id),
    message: asString(row.message),
    createdAt: stamp(row.created_at),
    sender,
  };
}

export async function listMeetingChatMessages(meetingId: number, userId: number) {
  await ensureMeetingMessagesTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT m.id, m.meeting_id, m.sender_user_id, m.message, m.created_at,
            u.full_name, u.profile_image
     FROM meeting_messages m
     LEFT JOIN users u ON u.user_id = m.sender_user_id
     WHERE m.meeting_id = ?
     ORDER BY m.created_at ASC, m.id ASC`,
    [meetingId]
  );
  return rows.map((row) =>
    mapMessage(row, {
      id: asNumber(row.sender_user_id),
      name: asString(row.full_name, "Participant"),
      avatar: asNullableString(row.profile_image),
    })
  );
}

export async function createMeetingChatMessage(
  meetingId: number,
  userId: number,
  rawMessage: string
) {
  await ensureMeetingMessagesTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const message = rawMessage.trim();
  if (!message) {
    throw new HttpError(400, "Message is required.");
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    throw new HttpError(400, "Message is too long.");
  }
  const sender = await getPublicUserById(userId);
  const id = await insertRow("meeting_messages", {
    meeting_id: meetingId,
    sender_user_id: userId,
    message,
  });
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT id, meeting_id, sender_user_id, message, created_at
     FROM meeting_messages
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  const row = rows[0];
  if (!row) throw new HttpError(500, "Unable to save chat message.");
  return mapMessage(row, {
    id: sender.user_id,
    name: sender.full_name,
    avatar: sender.profile_image,
  });
}
