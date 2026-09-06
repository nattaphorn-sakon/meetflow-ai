"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { api, type MeetingChatMessageDto } from "@/app/lib/api";
import { REALTIME_EVENTS } from "@/lib/notification-types";

export const MAX_MEETING_CHAT_LENGTH = 2000;

function asId(value: unknown): number {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function asNullableText(value: unknown): string | null {
  if (value == null) return null;
  const text = String(value).trim();
  return text || null;
}

export function parseMeetingChatMessage(payload: unknown): MeetingChatMessageDto | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as Record<string, unknown>;
  const senderRaw =
    row.sender && typeof row.sender === "object"
      ? (row.sender as Record<string, unknown>)
      : null;
  const id = asId(row.id);
  const meetingId = asId(row.meetingId ?? row.meeting_id);
  const senderId = asId(senderRaw?.id ?? senderRaw?.user_id);
  if (!id || !meetingId || !senderId) return null;
  return {
    id,
    meetingId,
    message: String(row.message ?? ""),
    createdAt: String(row.createdAt ?? row.created_at ?? ""),
    sender: {
      id: senderId,
      name: String(senderRaw?.name ?? senderRaw?.full_name ?? "Participant").trim() || "Participant",
      avatar: asNullableText(senderRaw?.avatar ?? senderRaw?.profileImage ?? senderRaw?.profile_image),
    },
  };
}

function upsertMessages(
  current: MeetingChatMessageDto[],
  incoming: MeetingChatMessageDto[]
) {
  const map = new Map<number, MeetingChatMessageDto>();
  for (const item of current) map.set(item.id, item);
  for (const item of incoming) map.set(item.id, item);
  return [...map.values()].sort((a, b) => {
    const time = a.createdAt.localeCompare(b.createdAt);
    return time !== 0 ? time : a.id - b.id;
  });
}

type UseMeetingChatArgs = {
  meetingId: number | string | null;
  enabled: boolean;
  sendMeetingChat: (message: string) => Promise<MeetingChatMessageDto>;
  onMeetingEvent: (event: string, handler: (payload: unknown) => void) => () => void;
};

export function useMeetingChat({
  meetingId,
  enabled,
  sendMeetingChat,
  onMeetingEvent,
}: UseMeetingChatArgs) {
  const [messages, setMessages] = useState<MeetingChatMessageDto[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const sendingRef = useRef(false);
  const meetingKey = asId(meetingId);

  const merge = useCallback(
    (incoming: MeetingChatMessageDto) => {
      if (!meetingKey || incoming.meetingId !== meetingKey) return;
      setMessages((current) => upsertMessages(current, [incoming]));
    },
    [meetingKey]
  );

  const loadHistory = useCallback(async () => {
    if (!meetingKey) return;
    const result = await api.meetingMessages(meetingKey);
    if (!result.ok || !result.data) return;
    setMessages((current) => upsertMessages(current, result.data ?? []));
    setLoaded(true);
  }, [meetingKey]);

  useEffect(() => {
    if (!enabled || !meetingKey) {
      setMessages([]);
      setError(null);
      setLoaded(false);
      return;
    }
    setLoaded(false);
    void loadHistory();
  }, [enabled, loadHistory, meetingKey]);

  useEffect(() => {
    if (!enabled || !meetingKey) return;
    const offMessage = onMeetingEvent(REALTIME_EVENTS.meetingChatMessage, (payload) => {
      const next = parseMeetingChatMessage(payload);
      if (next) merge(next);
    });
    const offReconnect = onMeetingEvent("signal:reconnect", () => {
      void loadHistory();
    });
    return () => {
      offMessage();
      offReconnect();
    };
  }, [enabled, loadHistory, meetingKey, merge, onMeetingEvent]);

  const send = useCallback(
    async (raw: string) => {
      const message = raw.trim();
      if (!message) return false;
      if (message.length > MAX_MEETING_CHAT_LENGTH) {
        setError("Message is too long.");
        return false;
      }
      if (sendingRef.current) return false;
      sendingRef.current = true;
      setSending(true);
      setError(null);
      try {
        const saved = parseMeetingChatMessage(await sendMeetingChat(message));
        if (saved) merge(saved);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to send message.");
        return false;
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [merge, sendMeetingChat]
  );

  return { messages, sending, error, loaded, send };
}
