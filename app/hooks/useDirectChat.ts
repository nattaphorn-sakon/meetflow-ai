"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { api, type DirectMessageDto } from "@/app/lib/api";
import {
  isDirectMessageForPeer,
  MAX_DIRECT_MESSAGE_LENGTH,
  parseDirectMessage,
  upsertDirectMessages,
} from "@/app/lib/direct-message";
import { useRealtime } from "@/app/context/RealtimeContext";

export function useDirectChat(
  peerId: number,
  userId: number | undefined,
  enabled = true
) {
  const {
    refreshDirectMessageUnread,
    subscribeDirectMessage,
    subscribeDirectMessageRead,
    subscribeDirectMessageTyping,
  } = useRealtime();
  const [messages, setMessages] = useState<DirectMessageDto[]>([]);
  const [sending, setSending] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const sendingRef = useRef(false);
  const typingRef = useRef(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingHeartbeatRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );
  const peerTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const merge = useCallback(
    (incoming: DirectMessageDto) => {
      if (!userId || !isDirectMessageForPeer(incoming, userId, peerId)) return;
      setMessages((current) => upsertDirectMessages(current, [incoming]));
    },
    [peerId, userId]
  );

  const loadHistory = useCallback(async () => {
    if (!enabled || !peerId) return;
    const result = await api.directMessages(peerId);
    if (!result.ok || !result.data) {
      if (!result.ok) {
        setError(result.message || "Unable to load messages.");
      }
      setLoaded(true);
      return;
    }
    setError(null);
    setMessages((current) => upsertDirectMessages(current, result.data ?? []));
    setLoaded(true);
    await refreshDirectMessageUnread();
  }, [enabled, peerId, refreshDirectMessageUnread]);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      setMessages([]);
      setError(null);
      setLoaded(false);
      void loadHistory();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, loadHistory]);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      void loadHistory();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [enabled, loadHistory]);

  useEffect(() => {
    if (!enabled) return;
    return subscribeDirectMessage((incoming) => {
      merge(incoming);
      void loadHistory();
    });
  }, [enabled, loadHistory, merge, subscribeDirectMessage]);

  useEffect(() => {
    if (!enabled || !userId) return;
    return subscribeDirectMessageTyping((event) => {
      if (
        event.senderUserId !== peerId ||
        event.recipientUserId !== userId
      ) {
        return;
      }
      setPeerTyping(event.typing);
      if (peerTypingTimerRef.current) {
        clearTimeout(peerTypingTimerRef.current);
      }
      if (event.typing) {
        peerTypingTimerRef.current = setTimeout(
          () => setPeerTyping(false),
          6000
        );
      }
    });
  }, [enabled, peerId, subscribeDirectMessageTyping, userId]);

  useEffect(() => {
    if (!enabled) return;
    return subscribeDirectMessageRead(() => {
      void loadHistory();
    });
  }, [enabled, loadHistory, subscribeDirectMessageRead]);

  const stopTypingNow = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (typingHeartbeatRef.current) {
      clearInterval(typingHeartbeatRef.current);
      typingHeartbeatRef.current = null;
    }
    if (!typingRef.current) return;
    typingRef.current = false;
    void api.sendDirectMessageTyping(peerId, false);
  }, [peerId]);

  useEffect(
    () => () => {
      stopTypingNow();
      if (peerTypingTimerRef.current) clearTimeout(peerTypingTimerRef.current);
    },
    [stopTypingNow]
  );

  const updateTyping = useCallback(
    (typing: boolean) => {
      if (!enabled) return;
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      if (typing) {
        if (!typingRef.current) {
          typingRef.current = true;
          void api.sendDirectMessageTyping(peerId, true);
        }
        if (!typingHeartbeatRef.current) {
          typingHeartbeatRef.current = setInterval(() => {
            void api.sendDirectMessageTyping(peerId, true);
          }, 2000);
        }
        return;
      }
      if (!typingRef.current) return;
      typingTimerRef.current = setTimeout(stopTypingNow, 2000);
    },
    [enabled, peerId, stopTypingNow]
  );

  const send = useCallback(
    async (raw: string) => {
      const message = raw.trim();
      if (!message) return false;
      if (message.length > MAX_DIRECT_MESSAGE_LENGTH) {
        setError("Message is too long.");
        return false;
      }
      if (sendingRef.current) return false;
      sendingRef.current = true;
      stopTypingNow();
      setSending(true);
      setError(null);
      try {
        const result = await api.sendDirectMessage(peerId, message);
        if (!result.ok || !result.data) {
          setError(result.message || "Unable to send message.");
          return false;
        }
        const saved = parseDirectMessage(result.data);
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
    [merge, peerId, stopTypingNow]
  );

  const sendAttachment = useCallback(
    async (file: File, caption = "") => {
      if (sendingRef.current) return false;
      sendingRef.current = true;
      stopTypingNow();
      setSending(true);
      setError(null);
      try {
        const result = await api.uploadDirectMessage(peerId, file, caption);
        if (!result.ok || !result.data) {
          setError(result.message || "Unable to send file.");
          return false;
        }
        const saved = parseDirectMessage(result.data);
        if (saved) merge(saved);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to send file.");
        return false;
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [merge, peerId, stopTypingNow]
  );

  return {
    messages,
    sending,
    peerTyping,
    error,
    loaded,
    send,
    sendAttachment,
    updateTyping,
  };
}
