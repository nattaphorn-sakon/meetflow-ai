
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  Plus,
  Search,
  Video,
  Music,
  Calendar,
  Clock,
  FileAudio,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { useApp } from "@/app/context/AppContext";

type Recording = {
  media_id: number;
  workspace_id: number;
  uploaded_by: number;
  title: string;
  file_name: string;
  file_type: "video" | "audio";
  mime_type: string | null;
  file_size: number;
  duration_seconds: number | string | null;
  language: string | null;
  status: "uploaded" | "processing" | "completed" | "failed";
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

const filters = ["All", "Video", "Audio"] as const;

type Filter = (typeof filters)[number];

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

function formatDuration(value: number | string | null) {
  if (value === null || value === undefined) {
    return "--:--";
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return "--:--";
  }

  const seconds = Math.floor(numericValue);

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function HistoryPage() {
  const { activeWorkspaceId } = useApp();

  const workspaceId = Number(activeWorkspaceId);

  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState<number | null>(null);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecordings() {
      setLoading(true);
      setError("");
      setRecordings([]);
      setLoadedWorkspaceId(null);

      if (
        !Number.isInteger(workspaceId) ||
        workspaceId <= 0
      ) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `/api/ai-studio?workspace_id=${workspaceId}`,
          {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin",
            signal: controller.signal,
          }
        );

        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          const message =
            typeof result?.message === "string"
              ? result.message
              : typeof result?.error === "string"
              ? result.error
              : "Unable to load recording history.";

          throw new Error(message);
        }

        if (!Array.isArray(result.data)) {
          throw new Error("Invalid recording history response.");
        }

        if (!controller.signal.aborted) {
          setRecordings(result.data);
          setLoadedWorkspaceId(workspaceId);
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

    void loadRecordings();

    return () => controller.abort();

  }, [workspaceId, reloadKey]);

  const currentRecordings =
    loadedWorkspaceId === workspaceId
      ? recordings
      : [];

  const filteredRecordings = currentRecordings.filter((recording) => {
    const keyword = query.trim().toLowerCase();

    const matchesSearch =
      recording.title.toLowerCase().includes(keyword) ||
      recording.file_name.toLowerCase().includes(keyword);

    const matchesType =
      filter === "All" ||
      recording.file_type === filter.toLowerCase();

    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <Link
          href="/ai-studio/new"
          className="flex items-center gap-2 rounded-xl bg-[#3B5BFF] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#244BFF]"
        >
          <Plus size={18} />
          New Transcription
        </Link>

        <button
          type="button"
          disabled={loading}
          onClick={() => setReloadKey((previous) => previous + 1)}
          className="flex items-center gap-2 rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-4 py-2.5 text-sm font-medium text-[var(--mf-text)] transition hover:bg-[var(--mf-subtle)] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>

      </div>

      {/* Search and Filters */}
      <div className="flex flex-wrap items-center gap-3">

        <div className="relative w-full sm:w-[320px]">

          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search recordings..."
            className="h-12 w-full rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] pl-11 pr-4 text-sm text-[var(--mf-text)] outline-none transition focus:border-[#3B5BFF]"
          />

        </div>

        <div className="flex items-center gap-2">

          {filters.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-full px-5 py-3 text-sm font-medium transition ${
                filter === item
                  ? "bg-[#155DFC] text-white"
                  : "bg-[var(--mf-subtle)] text-[var(--mf-muted)] hover:bg-gray-200"
              }`}
            >
              {item}
            </button>
          ))}

        </div>

      </div>

      {/* Recording Count */}
      {!loading && !error && loadedWorkspaceId === workspaceId && (
        <p className="text-sm text-[var(--mf-muted)]">
          Showing {filteredRecordings.length} of {currentRecordings.length} recordings
        </p>
      )}

      {/* No Workspace */}
      {!activeWorkspaceId && (
        <div className="rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-8 text-center text-sm text-[var(--mf-muted)]">
          Please select a workspace first.
        </div>
      )}

      {/* Loading State */}
      {activeWorkspaceId && loading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] py-20">

          <Loader2
            size={32}
            className="animate-spin text-[#155DFC]"
          />

          <p className="mt-4 text-sm text-[var(--mf-muted)]">
            Loading recordings...
          </p>

        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-100 bg-red-50 p-5"
        >

          <div className="flex items-center gap-2 text-sm font-medium text-red-600">
            <AlertCircle size={20} />
            {error}
          </div>

          <button
            type="button"
            onClick={() => setReloadKey((previous) => previous + 1)}
            className="mt-4 rounded-xl bg-red-100 px-4 py-2 text-sm font-medium text-red-600"
          >
            Try Again
          </button>

        </div>
      )}

      {/* Recording List */}
      {!loading && !error && loadedWorkspaceId === workspaceId && (
        <div className="space-y-4">

          {filteredRecordings.map((recording) => (
            <article
              key={recording.media_id}
              className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-5 shadow-sm sm:flex-nowrap"
            >

              {/* File Icon */}
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EAF1FF] text-[#155DFC]">

                {recording.file_type === "video" ? (
                  <Video size={24} />
                ) : (
                  <Music size={24} />
                )}

              </div>

              {/* Recording Information */}
              <div className="min-w-0 flex-1">

                <h2 className="truncate text-base font-semibold text-[var(--mf-text)]">
                  {recording.title}
                </h2>

                <p className="mt-1 truncate text-sm text-[var(--mf-muted)]">
                  {recording.file_name}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--mf-muted)]">

                  <span className="flex items-center gap-1.5">
                    <Calendar size={14} />
                    {formatDate(recording.created_at)}
                  </span>

                  <span className="flex items-center gap-1.5">
                    <Clock size={14} />
                    {formatDuration(recording.duration_seconds)}
                  </span>

                  <span className="rounded-full bg-[var(--mf-subtle)] px-3 py-1 capitalize">
                    {recording.file_type}
                  </span>

                  <span className="rounded-full bg-[var(--mf-subtle)] px-3 py-1">
                    {(Number(recording.file_size) / 1024 / 1024).toFixed(2)} MB
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 font-medium ${
                      statusStyles[recording.status].className
                    }`}
                  >
                    {statusStyles[recording.status].label}
                  </span>

                </div>
              </div>

              {/* Detail API not connected yet */}
              <Link
  href={`/ai-studio/${recording.media_id}`}
  className="rounded-full bg-[#155DFC] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#1249D8]"
>
  View
</Link>

            </article>
          ))}

          {/* Empty State */}
          {filteredRecordings.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-6 py-20 text-center">

              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF1FF]">

                <FileAudio
                  size={30}
                  className="text-[#3B5BFF]"
                />

              </div>

              <h3 className="mt-4 font-semibold text-[var(--mf-text)]">
                No recordings found
              </h3>

              <p className="mt-2 text-sm text-[var(--mf-muted)]">
                Try another search or upload a new recording.
              </p>

              <Link
                href="/ai-studio/new"
                className="mt-5 flex items-center gap-2 rounded-xl bg-[#3B5BFF] px-5 py-2.5 text-sm font-medium text-white"
              >
                <Plus size={16} />
                New Transcription
              </Link>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
