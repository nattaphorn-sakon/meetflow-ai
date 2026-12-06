
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  ArrowLeft,
  Video,
  Music,
  History,
  Sparkles,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AudioLines,
  Trash2,
  Copy,
  Check,
} from "lucide-react";

import { useApp } from "@/app/context/AppContext";
import MediaAnalysis from "./MediaAnalysis";

// Transcript segment
type TranscriptSegment = {
  segment_order: number;
  speaker_name: string | null;
  start_seconds: number | null;
  end_seconds: number | null;
  text: string;
};

// Recording data
type Recording = {
  media_id: number;
  workspace_id: number;
  uploaded_by: number;
  title: string;
  file_name: string;
  file_type: "video" | "audio";
  mime_type: string;
  file_size: number;
  duration_seconds: number | string | null;
  language: string | null;
  status: "uploaded" | "processing" | "completed" | "failed";
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  media_url: string;
  transcript?: string;
  segments?: TranscriptSegment[];
  processing_time_seconds?: number;
};

const cardClass =
  "rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-5 sm:p-6";

const statusStyles: Record<
  Recording["status"],
  { label: string; className: string }
> = {
  uploaded: {
    label: "Uploaded",
    className: "bg-gray-100 text-gray-600",
  },
  processing: {
    label: "Processing",
    className: "bg-blue-50 text-blue-600",
  },
  completed: {
    label: "Completed",
    className: "bg-green-50 text-green-600",
  },
  failed: {
    label: "Failed",
    className: "bg-red-50 text-red-600",
  },
};

// Format recording duration
function formatDuration(
  value: number | string | null
) {
  if (value === null) return "--:--";

  const numericValue = Number(value);

  if (
    !Number.isFinite(numericValue) ||
    numericValue < 0
  ) {
    return "--:--";
  }

  const seconds = Math.floor(numericValue);

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(remainingSeconds).padStart(2, "0");

  return hours > 0
    ? `${hours}:${mm}:${ss}`
    : `${mm}:${ss}`;
}

// Format date
function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value.replace(" ", "T"));

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// Format language
function formatLanguage(language: string | null) {
  if (!language) return "Not detected";

  const languages: Record<string, string> = {
    th: "Thai",
    en: "English",
    zh: "Chinese",
    ja: "Japanese",
    ko: "Korean",
    mixed: "Mixed languages",
    und: "Unknown",
  };

  return languages[language] || language;
}

// Get recording and transcript
async function fetchRecording(
  mediaId: number,
  workspaceId: number,
  signal?: AbortSignal
): Promise<Recording> {
  const response = await fetch(
    `/api/ai-studio/${mediaId}`,
    {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
      signal,
    }
  );

  const result = await response.json().catch(
    () => null
  );

  if (!response.ok || !result?.success) {
    throw new Error(
      typeof result?.message === "string"
        ? result.message
        : typeof result?.error === "string"
          ? result.error
          : "Unable to load recording."
    );
  }

  if (!result.data) {
    throw new Error("Recording not found.");
  }

  if (
    Number(result.data.media_id) !== mediaId ||
    Number(result.data.workspace_id) !== workspaceId
  ) {
    throw new Error(
      "This recording belongs to another workspace."
    );
  }

  return result.data;
}

// Main page
export default function RecordingDetailPage() {
  const params = useParams<{ id: string }>();

  const mediaId = Number(params.id);

  const { activeWorkspaceId } = useApp();

  const workspaceId = Number(activeWorkspaceId);

  return (
    <RecordingDetail
      key={`${workspaceId}-${mediaId}`}
      mediaId={mediaId}
      workspaceId={workspaceId}
    />
  );
}

function RecordingDetail({
  mediaId,
  workspaceId,
}: {
  mediaId: number;
  workspaceId: number;
}) {
  const [recording, setRecording] =
    useState<Recording | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [mediaError, setMediaError] = useState("");

  const [localDuration, setLocalDuration] =
    useState<number | null>(null);

  const [processing, setProcessing] =
    useState(false);

  const [processError, setProcessError] =
    useState("");

  const [copied, setCopied] =
    useState(false);

  const [copyError, setCopyError] =
    useState("");

  const processingRef = useRef(false);

  const videoRef =
    useRef<HTMLVideoElement | null>(null);

  const audioRef =
    useRef<HTMLAudioElement | null>(null);

  // Load recording information
  useEffect(() => {
    const controller = new AbortController();

    async function loadRecording() {
      setLoading(true);
      setError("");
      setMediaError("");

      if (
        !Number.isInteger(mediaId) ||
        mediaId <= 0
      ) {
        setError("Invalid recording ID.");
        setLoading(false);
        return;
      }

      if (
        !Number.isInteger(workspaceId) ||
        workspaceId <= 0
      ) {
        setError("Please select a workspace first.");
        setLoading(false);
        return;
      }

      try {
        const data = await fetchRecording(
          mediaId,
          workspaceId,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setRecording(data);
        }

      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadRecording();

    return () => controller.abort();

  }, [mediaId, workspaceId]);

  // Check processing status after refreshing the page
  useEffect(() => {
    if (
      recording?.status !== "processing" ||
      processing
    ) {
      return;
    }

    const controller = new AbortController();

    let checking = false;

    const timer = window.setInterval(
      async () => {
        if (checking) return;

        checking = true;

        try {
          const data = await fetchRecording(
            mediaId,
            workspaceId,
            controller.signal
          );

          if (!controller.signal.aborted) {
            setRecording(data);

            if (data.status === "completed") {
              setProcessError("");
            }

            if (data.status === "failed") {
              setProcessError(
                "Transcription failed. Please try again."
              );
            }
          }
        } catch {
          // Retry on the next status check
        } finally {
          checking = false;
        }
      },
      3000
    );

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };

  }, [
    mediaId,
    workspaceId,
    recording?.status,
    processing,
  ]);

  // Reset copied status
  useEffect(() => {
    if (!copied) return;

    const timer = window.setTimeout(
      () => setCopied(false),
      2000
    );

    return () => window.clearTimeout(timer);

  }, [copied]);

  // Start FFmpeg and Faster-Whisper
  const handleStartTranscription = async () => {
    if (
      processingRef.current ||
      !recording ||
      recording.status === "processing" ||
      recording.status === "completed"
    ) {
      return;
    }

    processingRef.current = true;

    setProcessing(true);
    setProcessError("");
    setCopyError("");

    try {
      const response = await fetch(
        `/api/ai-studio/${mediaId}/process`,
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      const result = await response.json().catch(
        () => null
      );

      if (!response.ok || !result?.success) {
        throw new Error(
          typeof result?.message === "string"
            ? result.message
            : typeof result?.error === "string"
              ? result.error
              : "Unable to transcribe recording."
        );
      }

      const data = result.data as Recording;

      if (
        !data ||
        Number(data.media_id) !== mediaId ||
        Number(data.workspace_id) !== workspaceId ||
        data.status !== "completed" ||
        !data.transcript?.trim()
      ) {
        throw new Error(
          "Transcription was not completed."
        );
      }

      // Show actual saved transcript
      setRecording(data);

    } catch (err) {
      setProcessError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );

      // Reload actual database status
      try {
        const latest = await fetchRecording(
          mediaId,
          workspaceId
        );

        setRecording(latest);

        if (
          latest.status === "completed" &&
          latest.transcript?.trim()
        ) {
          setProcessError("");
        }

      } catch {
        // Preserve the original error message
      }

    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // Copy full transcript
  const handleCopyTranscript = async () => {
    if (!recording?.transcript) return;

    setCopyError("");

    try {
      await navigator.clipboard.writeText(
        recording.transcript
      );

      setCopied(true);

    } catch {
      setCopyError(
        "Unable to copy transcript."
      );
    }
  };

  // Jump to the selected timestamp
  const handleSeek = (seconds: number | null) => {
    if (
      seconds === null ||
      !Number.isFinite(seconds) ||
      seconds < 0
    ) {
      return;
    }

    const player =
      recording?.file_type === "video"
        ? videoRef.current
        : audioRef.current;

    if (!player) return;

    player.currentTime = seconds;

    void player.play().catch(() => {
      // User can manually press play
    });
  };

  // Loading screen
  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">

        <Loader2
          size={36}
          className="animate-spin text-[#155DFC]"
        />

        <p className="mt-4 text-sm text-[var(--mf-muted)]">
          Loading recording...
        </p>

      </div>
    );
  }

  // Error screen
  if (
    error ||
    !recording ||
    Number(recording.media_id) !== mediaId ||
    Number(recording.workspace_id) !== workspaceId
  ) {
    return (
      <div className="p-4 sm:p-6">

        <div className={`${cardClass} py-16 text-center`}>

          <AlertCircle
            size={36}
            className="mx-auto text-red-500"
          />

          <h2 className="mt-4 text-lg font-semibold text-[var(--mf-text)]">
            Unable to open recording
          </h2>

          <p className="mt-2 text-sm text-[var(--mf-muted)]">
            {error || "Recording not found."}
          </p>

          <Link
            href="/ai-studio/history"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#155DFC] px-5 py-2.5 text-sm font-medium text-white"
          >
            <ArrowLeft size={16} />
            Back to History
          </Link>

        </div>

      </div>
    );
  }

  const duration =
    recording.duration_seconds ?? localDuration;

  const fileSize = (
    Number(recording.file_size) /
    1024 /
    1024
  ).toFixed(2);

  const isProcessing =
    processing ||
    recording.status === "processing";

  const hasTranscript = Boolean(
    recording.transcript?.trim()
  );

  const segments =
    recording.segments || [];

  const status = isProcessing
    ? statusStyles.processing
    : statusStyles[recording.status];

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">

        <div className="min-w-0">

          <div className="flex flex-wrap items-center gap-3">

            <h1 className="break-words text-2xl font-semibold text-[var(--mf-text)]">
              {recording.title}
            </h1>

            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
            >
              {status.label}
            </span>

          </div>

          <p className="mt-2 break-all text-sm text-[var(--mf-muted)]">
            {recording.file_name}
          </p>

        </div>

        <div className="flex flex-wrap items-center gap-2">

          <Link
            href="/ai-studio/history"
            className="flex items-center gap-2 rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-5 py-2.5 text-sm font-medium text-[var(--mf-text)] hover:bg-[var(--mf-subtle)]"
          >
            <History size={17} />
            History
          </Link>

          <button
            type="button"
            disabled
            title="Delete API is not connected yet."
            className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-red-200 px-5 py-2.5 text-sm font-medium text-red-500 opacity-50"
          >
            <Trash2 size={17} />
            Delete
          </button>

        </div>

      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[2fr_1fr]">

        {/* Left column */}
        <div className="min-w-0 space-y-6">

          {/* Recording Information */}
          <section className={cardClass}>

            <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--mf-text)]">

              {recording.file_type === "video" ? (
                <Video
                  size={20}
                  className="text-[#155DFC]"
                />
              ) : (
                <Music
                  size={20}
                  className="text-[#155DFC]"
                />
              )}

              Recording Information

            </h2>

            <div className="mt-5">

              {recording.file_type === "video" ? (

                <video
                  ref={videoRef}
                  key={recording.media_id}
                  src={recording.media_url}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video w-full rounded-xl bg-black object-contain"
                  onLoadedMetadata={(event) => {
                    const value =
                      event.currentTarget.duration;

                    if (Number.isFinite(value)) {
                      setLocalDuration(value);
                    }
                  }}
                  onError={() =>
                    setMediaError(
                      "Unable to play this video."
                    )
                  }
                />

              ) : (

                <div className="rounded-xl bg-[var(--mf-subtle)] p-6">

                  <div className="mb-6 flex flex-col items-center">

                    <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#EAF1FF]">

                      <Music
                        size={42}
                        className="text-[#155DFC]"
                      />

                    </div>

                    <p className="mt-4 text-sm font-medium text-[var(--mf-text)]">
                      {recording.title}
                    </p>

                  </div>

                  <audio
                    ref={audioRef}
                    key={recording.media_id}
                    src={recording.media_url}
                    controls
                    preload="metadata"
                    className="w-full"
                    onLoadedMetadata={(event) => {
                      const value =
                        event.currentTarget.duration;

                      if (Number.isFinite(value)) {
                        setLocalDuration(value);
                      }
                    }}
                    onError={() =>
                      setMediaError(
                        "Unable to play this audio file."
                      )
                    }
                  />

                </div>

              )}

            </div>

            {mediaError && (
              <p
                role="alert"
                className="mt-4 text-sm text-red-500"
              >
                {mediaError}
              </p>
            )}

            {/* File details */}
            <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-[var(--mf-subtle)] p-4 sm:grid-cols-4">

              {[
                {
                  label: "File type",
                  value: recording.file_type,
                },
                {
                  label: "File size",
                  value: `${fileSize} MB`,
                },
                {
                  label: "Duration",
                  value: formatDuration(duration),
                },
                {
                  label: "Language",
                  value: formatLanguage(
                    recording.language
                  ),
                },
              ].map((item) => (

                <div key={item.label}>

                  <p className="text-xs text-[var(--mf-muted)]">
                    {item.label}
                  </p>

                  <p className="mt-1 text-sm font-medium capitalize text-[var(--mf-text)]">
                    {item.value}
                  </p>

                </div>

              ))}

            </div>

            {/* Start Transcription */}
            <div className="mt-5 flex justify-end">

              <button
                type="button"
                onClick={handleStartTranscription}
                disabled={
                  isProcessing ||
                  recording.status === "completed"
                }
                className="flex items-center gap-2 rounded-xl bg-[#155DFC] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1249D8] disabled:cursor-not-allowed disabled:opacity-50"
              >

                {isProcessing ? (
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                ) : hasTranscript ? (
                  <CheckCircle2 size={17} />
                ) : (
                  <Sparkles size={17} />
                )}

                {isProcessing
                  ? "Transcribing..."
                  : recording.status === "completed"
                    ? "Transcription Completed"
                    : recording.status === "failed"
                      ? "Retry Transcription"
                      : "Start Transcription"}

              </button>

            </div>

            {/* Processing status */}
            {isProcessing && (
              <div
                role="status"
                className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4"
              >

                <div className="flex items-center gap-3 text-sm font-medium text-blue-600">

                  <Loader2
                    size={20}
                    className="shrink-0 animate-spin"
                  />

                  Transcribing your recording...

                </div>

                <p className="mt-2 text-xs leading-relaxed text-blue-500">
                  Preparing audio and converting speech
                  into text using AI.
                </p>

              </div>
            )}

            {/* Transcription success */}
            {!isProcessing && hasTranscript && (
              <div
                role="status"
                className="mt-5 rounded-xl border border-green-100 bg-green-50 p-4"
              >

                <div className="flex items-center gap-3 text-sm font-medium text-green-600">

                  <CheckCircle2
                    size={20}
                    className="shrink-0"
                  />

                  Transcription completed successfully.

                </div>

                <p className="mt-2 text-xs text-green-600">

                  {segments.length} transcript segments generated.

                  {recording.processing_time_seconds !==
                    undefined &&
                    recording.processing_time_seconds > 0 &&
                    ` Processing time: ${recording.processing_time_seconds.toFixed(2)} seconds.`}

                </p>

              </div>
            )}

            {/* Processing error */}
            {processError && (
              <div
                role="alert"
                className="mt-5 flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600"
              >

                <AlertCircle
                  size={20}
                  className="shrink-0"
                />

                {processError}

              </div>
            )}

          </section>

        <MediaAnalysis
  key={mediaId}
  mediaId={mediaId}
  hasTranscript={hasTranscript}
/>
        </div>

        {/* Right column */}
        <div className="min-w-0 space-y-6">

          {/* Recent Activity */}
          <section className={cardClass}>

            <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--mf-text)]">

              <History
                size={20}
                className="text-[#155DFC]"
              />

              Recent Activity

            </h2>

            <div className="mt-5 space-y-4">

              {/* Recording uploaded */}
              <div className="flex items-start gap-3">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-600">

                  <CheckCircle2 size={18} />

                </div>

                <div>

                  <p className="text-sm font-medium text-[var(--mf-text)]">
                    Recording uploaded
                  </p>

                  <p className="mt-1 text-xs text-[var(--mf-muted)]">
                    {formatDate(recording.created_at)}
                  </p>

                </div>

              </div>

              {/* Transcription processing */}
              {isProcessing && (

                <div className="flex items-start gap-3">

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">

                    <Loader2
                      size={18}
                      className="animate-spin"
                    />

                  </div>

                  <div>

                    <p className="text-sm font-medium text-[var(--mf-text)]">
                      Transcription in progress
                    </p>

                    <p className="mt-1 text-xs text-[var(--mf-muted)]">
                      Processing recording
                    </p>

                  </div>

                </div>

              )}

              {/* Transcription completed */}
              {recording.status === "completed" &&
                recording.completed_at && (

                  <div className="flex items-start gap-3">

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-600">

                      <CheckCircle2 size={18} />

                    </div>

                    <div>

                      <p className="text-sm font-medium text-[var(--mf-text)]">
                        Transcription completed
                      </p>

                      <p className="mt-1 text-xs text-[var(--mf-muted)]">
                        {formatDate(recording.completed_at)}
                      </p>

                    </div>

                  </div>

              )}

            </div>

          </section>

          {/* Transcript */}
          <section className={cardClass}>

            <div className="flex flex-wrap items-center justify-between gap-3">

              <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--mf-text)]">

                <FileText
                  size={20}
                  className="text-[#155DFC]"
                />

                Transcript

              </h2>

              {hasTranscript && (

                <button
                  type="button"
                  onClick={handleCopyTranscript}
                  className="flex items-center gap-2 rounded-lg border border-[var(--mf-border)] px-3 py-2 text-xs font-medium text-[var(--mf-text)] transition hover:bg-[var(--mf-subtle)]"
                >

                  {copied ? (
                    <Check
                      size={15}
                      className="text-green-600"
                    />
                  ) : (
                    <Copy size={15} />
                  )}

                  {copied ? "Copied" : "Copy"}

                </button>

              )}

            </div>

            {/* Transcript loading */}
            {isProcessing ? (

              <div className="mt-5 flex flex-col items-center justify-center rounded-xl bg-[var(--mf-subtle)] px-4 py-14 text-center">

                <Loader2
                  size={36}
                  className="animate-spin text-[#155DFC]"
                />

                <h3 className="mt-4 text-sm font-semibold text-[var(--mf-text)]">
                  Transcribing audio...
                </h3>

                <p className="mt-2 text-sm text-[var(--mf-muted)]">
                  AI is converting speech into text.
                </p>

              </div>

            ) : hasTranscript ? (

              <>

                {/* Transcript information */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--mf-subtle)] p-3">

                  <span className="text-xs font-medium text-[var(--mf-text)]">
                    {formatLanguage(recording.language)}
                  </span>

                  <span className="text-xs text-[var(--mf-muted)]">
                    {segments.length} segments
                  </span>

                </div>

                {/* Timestamp segments */}
                <div className="mt-4 max-h-[600px] overflow-y-auto pr-1">

                  {segments.length > 0 ? (

                    segments.map((segment) => (

                      <div
                        key={segment.segment_order}
                        className="flex items-start gap-3 border-b border-[var(--mf-border)] py-3 last:border-b-0"
                      >

                        <button
                          type="button"
                          disabled={
                            segment.start_seconds === null
                          }
                          onClick={() =>
                            handleSeek(
                              segment.start_seconds
                            )
                          }
                          title="Play from this timestamp"
                          className="shrink-0 rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-[#155DFC] hover:bg-blue-100 disabled:cursor-default disabled:opacity-50"
                        >

                          {formatDuration(
                            segment.start_seconds
                          )}

                        </button>

                        <div className="min-w-0 flex-1">

                          {segment.speaker_name && (

                            <p className="mb-1 text-xs font-semibold text-[#155DFC]">
                              {segment.speaker_name}
                            </p>

                          )}

                          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--mf-text)]">
                            {segment.text}
                          </p>

                        </div>

                      </div>

                    ))

                  ) : (

                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--mf-text)]">
                      {recording.transcript}
                    </p>

                  )}

                </div>

                {copyError && (
                  <p
                    role="alert"
                    className="mt-3 text-xs text-red-500"
                  >
                    {copyError}
                  </p>
                )}

                <p className="mt-4 text-xs leading-relaxed text-[var(--mf-muted)]">
                  AI-generated transcript. Some words may
                  require manual review.
                </p>

              </>

            ) : (

              <div className="mt-5 flex flex-col items-center justify-center rounded-xl bg-[var(--mf-subtle)] px-4 py-14 text-center">

                <AudioLines
                  size={36}
                  className="text-[#155DFC]"
                />

                <h3 className="mt-4 text-sm font-semibold text-[var(--mf-text)]">
                  No transcript available yet
                </h3>

                <p className="mt-2 text-sm text-[var(--mf-muted)]">
                  Your transcript will appear here
                  after processing.
                </p>

              </div>

            )}

          </section>

        </div>

      </div>

    </div>
  );
}
