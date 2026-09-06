"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { api, type MeetingTranscriptDto } from "@/app/lib/api";
import {
  createBrowserSpeechRecognizer,
  isBrowserSpeechSttSupported,
} from "@/app/lib/stt/browser-speech-stt";
import { REALTIME_EVENTS } from "@/lib/notification-types";
import type { AuthUser } from "@/app/types";

export type LiveTranscriptLine = {
  key: string;
  id: number | null;
  meetingId: number;
  userId: number;
  userName: string;
  profileImage: string | null;
  text: string;
  isFinal: boolean;
  timestamp: string;
};

type TranscriptPayload = {
  id?: number | string | null;
  meetingId?: number | string;
  userId?: number | string;
  userName?: string;
  profileImage?: string | null;
  text?: string;
  isFinal?: boolean;
  timestamp?: string;
};

type UseMeetingTranscriptionArgs = {
  meetingId: number | string | null;
  enabled: boolean;
  micOn: boolean;
  stream: MediaStream | null;
  user: AuthUser | null;
  signalReady: boolean;
  emitMeetingEvent: (event: string, payload: unknown) => void;
  onMeetingEvent: (event: string, handler: (payload: unknown) => void) => () => void;
};

function asId(value: unknown): number {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function liveAudioTrack(stream: MediaStream | null): MediaStreamTrack | null {
  return (
    stream?.getAudioTracks().find((track) => track.readyState === "live") ?? null
  );
}

function fromSaved(row: MeetingTranscriptDto): LiveTranscriptLine {
  return {
    key: `saved-${row.id}`,
    id: row.id,
    meetingId: row.meeting_id,
    userId: row.user_id,
    userName: row.speaker_name,
    profileImage: row.profile_image,
    text: row.text,
    isFinal: true,
    timestamp: row.ended_at || row.created_at || new Date().toISOString(),
  };
}

function fromPayload(
  payload: TranscriptPayload,
  fallbackMeetingId: number
): LiveTranscriptLine | null {
  const userId = asId(payload.userId);
  const text = String(payload.text || "").trim();
  if (!userId || !text) return null;
  const isFinal = payload.isFinal !== false;
  const id = asId(payload.id);
  return {
    key: id ? `saved-${id}` : `partial-${userId}`,
    id: id || null,
    meetingId: asId(payload.meetingId) || fallbackMeetingId,
    userId,
    userName: String(payload.userName || "Participant"),
    profileImage: payload.profileImage ?? null,
    text,
    isFinal,
    timestamp: payload.timestamp || new Date().toISOString(),
  };
}

function mergeLine(current: LiveTranscriptLine[], next: LiveTranscriptLine) {
  const withoutPartial = current.filter(
    (line) => !(line.userId === next.userId && !line.isFinal)
  );
  if (next.id && withoutPartial.some((line) => line.id === next.id)) {
    return withoutPartial;
  }
  if (next.isFinal) {
    const last = withoutPartial[withoutPartial.length - 1];
    if (
      last &&
      last.isFinal &&
      last.userId === next.userId &&
      last.text === next.text &&
      Math.abs(new Date(last.timestamp).getTime() - new Date(next.timestamp).getTime()) <
        4000
    ) {
      return withoutPartial;
    }
  }
  return [...withoutPartial, next];
}

export function useMeetingTranscription({
  meetingId,
  enabled,
  micOn,
  stream,
  user,
  signalReady,
  emitMeetingEvent,
  onMeetingEvent,
}: UseMeetingTranscriptionArgs) {
  const [lines, setLines] = useState<LiveTranscriptLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const startedAtRef = useRef<string | null>(null);
  const lastFinalRef = useRef("");
  const activeRef = useRef(false);
  const userRef = useRef(user);
  const speakerNameRef = useRef("Participant");
  const persistRef = useRef<(text: string, startedAt: string | null) => Promise<void>>(
    async () => undefined
  );
  const emitRef = useRef(emitMeetingEvent);
  const meetingKey = asId(meetingId);

  const speakerName =
    user?.fullName || `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "Participant";
  userRef.current = user;
  speakerNameRef.current = speakerName;
  emitRef.current = emitMeetingEvent;
  const audioTrack = liveAudioTrack(stream);
  const audioTrackId = audioTrack?.id ?? "";

  const applyRemote = useCallback(
    (payload: unknown) => {
      if (!meetingKey) return;
      const line = fromPayload(payload as TranscriptPayload, meetingKey);
      if (!line) return;
      if (user?.userId && line.userId === user.userId && !line.isFinal) return;
      setLines((current) => mergeLine(current, line));
    },
    [meetingKey, user?.userId]
  );

  useEffect(() => {
    if (!meetingKey) {
      setLines([]);
      return;
    }
    let cancelled = false;
    void api.meetingTranscripts(meetingKey).then((result) => {
      if (cancelled || !result.ok || !result.data) return;
      const history = result.data.map(fromSaved);
      setLines((current) => {
        let next = history;
        for (const line of current) {
          if (line.id && history.some((row) => row.id === line.id)) continue;
          next = mergeLine(next, line);
        }
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [meetingKey]);

  useEffect(() => {
    if (!meetingKey) return;
    const offPartial = onMeetingEvent(REALTIME_EVENTS.transcriptPartial, applyRemote);
    const offFinal = onMeetingEvent(REALTIME_EVENTS.transcriptFinal, applyRemote);
    return () => {
      offPartial();
      offFinal();
    };
  }, [applyRemote, meetingKey, onMeetingEvent]);

  const persistAndBroadcast = useCallback(
    async (text: string, startedAt: string | null) => {
      if (!meetingKey || !user) return;
      const endedAt = new Date().toISOString();
      const local: LiveTranscriptLine = {
        key: `local-${endedAt}`,
        id: null,
        meetingId: meetingKey,
        userId: user.userId,
        userName: speakerName,
        profileImage: user.profileImage ?? null,
        text,
        isFinal: true,
        timestamp: endedAt,
      };
      setLines((current) => mergeLine(current, local));
      emitRef.current(REALTIME_EVENTS.transcriptFinal, {
        meetingId: String(meetingKey),
        text,
        isFinal: true,
        timestamp: endedAt,
      });
      const saved = await api.saveMeetingTranscript(meetingKey, {
        text,
        started_at: startedAt,
        ended_at: endedAt,
      });
      if (!saved.ok || !saved.data) return;
      console.log("[STT] broadcast transcript");
      setLines((current) => {
        const withoutLocal = current.filter((line) => line.key !== local.key);
        return mergeLine(withoutLocal, fromSaved(saved.data!));
      });
    },
    [meetingKey, speakerName, user]
  );
  persistRef.current = persistAndBroadcast;

  useEffect(() => {
    if (!meetingKey || !user || !enabled || !signalReady) {
      setListening(false);
      return;
    }

    const canListen = micOn && Boolean(audioTrackId);
    if (audioTrackId) {
      console.log("[STT] microphone track detected", {
        trackId: audioTrackId,
        enabled: audioTrack?.enabled,
        readyState: audioTrack?.readyState,
      });
    }

    if (!isBrowserSpeechSttSupported()) {
      setError("Live transcript needs Chrome or Edge.");
      return;
    }

    const speaker = userRef.current;
    if (!speaker) return;

    const recognizer = createBrowserSpeechRecognizer({
      onPartial(text) {
        if (!activeRef.current) return;
        const currentUser = userRef.current;
        if (!currentUser) return;
        if (!startedAtRef.current) startedAtRef.current = new Date().toISOString();
        setLines((current) =>
          mergeLine(current, {
            key: `partial-${currentUser.userId}`,
            id: null,
            meetingId: meetingKey,
            userId: currentUser.userId,
            userName: speakerNameRef.current,
            profileImage: currentUser.profileImage ?? null,
            text,
            isFinal: false,
            timestamp: new Date().toISOString(),
          })
        );
        emitRef.current(REALTIME_EVENTS.transcriptPartial, {
          meetingId: String(meetingKey),
          text,
          isFinal: false,
          timestamp: new Date().toISOString(),
        });
      },
      onFinal(text) {
        if (!activeRef.current) return;
        if (text === lastFinalRef.current) return;
        lastFinalRef.current = text;
        const startedAt = startedAtRef.current;
        startedAtRef.current = null;
        void persistRef.current(text, startedAt);
      },
      onError(message) {
        setError(message);
      },
    });

    if (!canListen) {
      activeRef.current = false;
      recognizer.destroy();
      setListening(false);
      return () => {
        recognizer.destroy();
      };
    }

    console.log("[STT] Starting transcription");
    console.log("[STT] participant:", speaker.userId);
    activeRef.current = true;
    setError(null);
    setListening(true);
    emitRef.current(REALTIME_EVENTS.transcriptStart, {
      meetingId: String(meetingKey),
      timestamp: new Date().toISOString(),
    });
    recognizer.start();

    return () => {
      activeRef.current = false;
      setListening(false);
      console.log("[STT] transcription stopped");
      recognizer.destroy();
      emitRef.current(REALTIME_EVENTS.transcriptStop, {
        meetingId: String(meetingKey),
        timestamp: new Date().toISOString(),
      });
    };
  }, [audioTrackId, enabled, meetingKey, micOn, signalReady, user?.userId]);

  return { lines, error, listening, supported: isBrowserSpeechSttSupported() };
}
