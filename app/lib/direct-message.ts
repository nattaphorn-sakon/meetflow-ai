import type { DirectMessageDto } from "@/app/lib/api";

export const MAX_DIRECT_MESSAGE_LENGTH = 2000;

const IMAGE_EXT = /\.(jpg|jpeg|png|webp|gif)$/i;

export function isImageAttachment(
  attachment:
    | { type?: string | null; name?: string | null; url?: string | null }
    | null
    | undefined
): boolean {
  if (!attachment) return false;
  if ((attachment.type || "").toLowerCase().startsWith("image/")) return true;
  return IMAGE_EXT.test(attachment.name || "") || IMAGE_EXT.test(attachment.url || "");
}

function asId(value: unknown): number {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function asNullableText(value: unknown): string | null {
  if (value == null) return null;
  const text = String(value).trim();
  return text || null;
}

export function parseDirectMessage(payload: unknown): DirectMessageDto | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as Record<string, unknown>;
  const senderRaw =
    row.sender && typeof row.sender === "object"
      ? (row.sender as Record<string, unknown>)
      : null;
  const attachmentRaw =
    row.attachment && typeof row.attachment === "object"
      ? (row.attachment as Record<string, unknown>)
      : null;
  const id = asId(row.id);
  const senderUserId = asId(row.senderUserId ?? row.sender_user_id ?? senderRaw?.id);
  const recipientUserId = asId(row.recipientUserId ?? row.recipient_user_id);
  const senderId = asId(senderRaw?.id ?? senderRaw?.user_id ?? senderUserId);
  if (!id || !senderUserId || !recipientUserId || !senderId) return null;
  return {
    id,
    senderUserId,
    recipientUserId,
    message: String(row.message ?? ""),
    createdAt: String(row.createdAt ?? row.created_at ?? ""),
    readAt: asNullableText(row.readAt ?? row.read_at),
    attachment: attachmentRaw?.url
      ? {
          url: String(attachmentRaw.url),
          name: String(attachmentRaw.name ?? "Attachment"),
          type: String(
            attachmentRaw.type ?? "application/octet-stream"
          ),
          size: Number(attachmentRaw.size ?? 0),
        }
      : null,
    sender: {
      id: senderId,
      name:
        String(senderRaw?.name ?? senderRaw?.full_name ?? "Member").trim() ||
        "Member",
      avatar: asNullableText(
        senderRaw?.avatar ?? senderRaw?.profileImage ?? senderRaw?.profile_image
      ),
    },
  };
}

export function upsertDirectMessages(
  current: DirectMessageDto[],
  incoming: DirectMessageDto[]
) {
  const map = new Map<number, DirectMessageDto>();
  for (const item of current) map.set(item.id, item);
  for (const item of incoming) map.set(item.id, item);
  return [...map.values()].sort((a, b) => {
    const time = a.createdAt.localeCompare(b.createdAt);
    return time !== 0 ? time : a.id - b.id;
  });
}

export function isDirectMessageForPeer(
  item: DirectMessageDto,
  userId: number,
  peerId: number
) {
  const ids = [item.senderUserId, item.recipientUserId];
  return ids.includes(userId) && ids.includes(peerId);
}
