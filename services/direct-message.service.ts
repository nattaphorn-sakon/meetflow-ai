import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { emitToUser } from "@/lib/realtime-emit";
import { REALTIME_EVENTS } from "@/lib/notification-types";
import {
  asNumber,
  asNullableString,
  asString,
  ensureDirectMessagesTable,
  insertRow,
} from "@/lib/schema";
import { getPublicUserById } from "@/services/user.service";
import { getUserPresence } from "@/lib/app-presence";

export const MAX_DIRECT_MESSAGE_LENGTH = 2000;
const HISTORY_LIMIT = 200;

export type DirectMessageRecord = {
  id: number;
  senderUserId: number;
  recipientUserId: number;
  message: string;
  createdAt: string;
  readAt: string | null;
  attachment: {
    url: string;
    name: string;
    type: string;
    size: number;
  } | null;
  sender: {
    id: number;
    name: string;
    avatar: string | null;
  };
};

export type DirectMessageConversationRecord = {
  peer: {
    id: number;
    name: string;
    avatar: string | null;
    online: boolean;
  };
  latestMessage: DirectMessageRecord;
  unreadCount: number;
};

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
): DirectMessageRecord {
  return {
    id: asNumber(row.id),
    senderUserId: asNumber(row.sender_user_id),
    recipientUserId: asNumber(row.recipient_user_id),
    message: asString(row.message),
    createdAt: stamp(row.created_at),
    readAt: row.read_at ? stamp(row.read_at) : null,
    attachment: row.attachment_url
      ? {
          url: asString(row.attachment_url),
          name: asString(row.attachment_name, "Attachment"),
          type: asString(row.attachment_type, "application/octet-stream"),
          size: asNumber(row.attachment_size),
        }
      : null,
    sender,
  };
}

export async function assertCanDirectMessage(viewerId: number, peerId: number) {
  if (viewerId === peerId) {
    throw new HttpError(400, "You cannot message yourself.");
  }
  const [shared] = await getPool().execute<RowDataPacket[]>(
    `SELECT 1
     FROM workspace_members viewer
     INNER JOIN workspace_members target
       ON target.workspace_id = viewer.workspace_id
     WHERE viewer.user_id = ? AND target.user_id = ?
     LIMIT 1`,
    [viewerId, peerId]
  );
  if (!shared[0]) throw new HttpError(404, "User not found");
}

export async function listDirectMessages(viewerId: number, peerId: number) {
  await ensureDirectMessagesTable();
  await assertCanDirectMessage(viewerId, peerId);
  const [readResult] = await getPool().execute<ResultSetHeader>(
    `UPDATE direct_messages
     SET read_at = CURRENT_TIMESTAMP
     WHERE sender_user_id = ? AND recipient_user_id = ? AND read_at IS NULL`,
    [peerId, viewerId]
  );
  if (readResult.affectedRows > 0) {
    await emitToUser(peerId, REALTIME_EVENTS.directMessageRead, {
      readerUserId: viewerId,
      readAt: new Date().toISOString(),
    });
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT m.id, m.sender_user_id, m.recipient_user_id, m.message, m.created_at,
            m.read_at, m.attachment_url, m.attachment_name,
            m.attachment_type, m.attachment_size,
            u.full_name, u.profile_image
     FROM direct_messages m
     LEFT JOIN users u ON u.user_id = m.sender_user_id
     WHERE (m.sender_user_id = ? AND m.recipient_user_id = ?)
        OR (m.sender_user_id = ? AND m.recipient_user_id = ?)
     ORDER BY m.created_at DESC, m.id DESC
     LIMIT ${HISTORY_LIMIT}`,
    [viewerId, peerId, peerId, viewerId]
  );
  return rows
    .map((row) =>
      mapMessage(row, {
        id: asNumber(row.sender_user_id),
        name: asString(row.full_name, "Member"),
        avatar: asNullableString(row.profile_image),
      })
    )
    .reverse();
}

export async function listDirectMessageConversations(
  viewerId: number
): Promise<DirectMessageConversationRecord[]> {
  await ensureDirectMessagesTable();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT m.id, m.sender_user_id, m.recipient_user_id, m.message, m.created_at,
            m.read_at, m.attachment_url, m.attachment_name,
            m.attachment_type, m.attachment_size,
            peer.user_id AS peer_id, peer.full_name AS peer_name,
            peer.profile_image AS peer_image
     FROM direct_messages m
     INNER JOIN (
       SELECT MAX(id) AS latest_id
       FROM direct_messages
       WHERE sender_user_id = ? OR recipient_user_id = ?
       GROUP BY LEAST(sender_user_id, recipient_user_id),
                GREATEST(sender_user_id, recipient_user_id)
     ) latest ON latest.latest_id = m.id
     INNER JOIN users peer
       ON peer.user_id = CASE
         WHEN m.sender_user_id = ? THEN m.recipient_user_id
         ELSE m.sender_user_id
       END
     ORDER BY m.created_at DESC, m.id DESC`,
    [viewerId, viewerId, viewerId]
  );
  const [unreadRows] = await getPool().execute<RowDataPacket[]>(
    `SELECT sender_user_id, COUNT(*) AS unread_count
     FROM direct_messages
     WHERE recipient_user_id = ? AND read_at IS NULL
     GROUP BY sender_user_id`,
    [viewerId]
  );
  const unreadByPeer = new Map(
    unreadRows.map((row) => [
      asNumber(row.sender_user_id),
      asNumber(row.unread_count),
    ])
  );
  return Promise.all(rows.map(async (row) => {
    const peer = {
      id: asNumber(row.peer_id),
      name: asString(row.peer_name, "Member"),
      avatar: asNullableString(row.peer_image),
      online: false,
    };
    peer.online = (await getUserPresence(peer.id)).online;
    return {
      peer,
      latestMessage: mapMessage(row, {
        id: asNumber(row.sender_user_id),
        name:
          asNumber(row.sender_user_id) === peer.id
            ? peer.name
            : "You",
        avatar:
          asNumber(row.sender_user_id) === peer.id ? peer.avatar : null,
      }),
      unreadCount: unreadByPeer.get(peer.id) ?? 0,
    };
  }));
}

export async function countUnreadDirectMessages(userId: number) {
  await ensureDirectMessagesTable();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT COUNT(*) AS unread_count
     FROM direct_messages
     WHERE recipient_user_id = ? AND read_at IS NULL`,
    [userId]
  );
  return asNumber(rows[0]?.unread_count);
}

export async function createDirectMessage(
  senderId: number,
  peerId: number,
  rawMessage: string,
  attachment?: {
    url: string;
    name: string;
    type: string;
    size: number;
  } | null
) {
  await ensureDirectMessagesTable();
  await assertCanDirectMessage(senderId, peerId);
  const message = rawMessage.trim();
  if (!message && !attachment) {
    throw new HttpError(400, "Message is required.");
  }
  if (message.length > MAX_DIRECT_MESSAGE_LENGTH) {
    throw new HttpError(400, "Message is too long.");
  }
  const sender = await getPublicUserById(senderId);
  const id = await insertRow("direct_messages", {
    sender_user_id: senderId,
    recipient_user_id: peerId,
    message,
    attachment_url: attachment?.url ?? null,
    attachment_name: attachment?.name ?? null,
    attachment_type: attachment?.type ?? null,
    attachment_size: attachment?.size ?? null,
  });
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT id, sender_user_id, recipient_user_id, message, created_at, read_at,
            attachment_url, attachment_name, attachment_type, attachment_size
     FROM direct_messages
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  const row = rows[0];
  if (!row) throw new HttpError(500, "Unable to save message.");
  const record = mapMessage(row, {
    id: sender.user_id,
    name: sender.full_name,
    avatar: sender.profile_image,
  });
  const payload = record as unknown as Record<string, unknown>;
  await Promise.all([
    emitToUser(peerId, REALTIME_EVENTS.directMessage, payload),
    emitToUser(senderId, REALTIME_EVENTS.directMessage, payload),
  ]);
  return record;
}
