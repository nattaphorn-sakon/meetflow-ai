
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  History,
  Plus,
  Search,
  Video,
  Music,
  Calendar,
  Clock,
  FileAudio,
} from "lucide-react";

type Recording = {
  id: number;
  title: string;
  fileName: string;
  type: "video" | "audio";
  duration: string;
  date: string;
  status: "Completed" | "Processing" | "Failed";
};

// Temporary data for UI testing
const recordings: Recording[] = [
  {
    id: 1,
    title: "Project Planning",
    fileName: "Project Planning.mp4",
    type: "video",
    duration: "24:36",
    date: "06/12/2026",
    status: "Completed",
  },
  {
    id: 2,
    title: "Team Discussion",
    fileName: "Team Discussion.mp3",
    type: "audio",
    duration: "12:45",
    date: "05/12/2026",
    status: "Completed",
  },
  {
    id: 3,
    title: "Weekly Review",
    fileName: "Weekly Review.m4a",
    type: "audio",
    duration: "08:20",
    date: "04/12/2026",
    status: "Processing",
  },
];

const filters = ["All", "Video", "Audio"] as const;

type Filter = (typeof filters)[number];

export default function HistoryPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  const filteredRecordings = recordings.filter((recording) => {
    const keyword = query.trim().toLowerCase();

    const matchesSearch =
      recording.title.toLowerCase().includes(keyword) ||
      recording.fileName.toLowerCase().includes(keyword);

    const matchesType =
      filter === "All" ||
      recording.type === filter.toLowerCase();

    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        

        <Link
          href="/ai-studio"
          className="flex items-center gap-2 rounded-xl bg-[#3B5BFF] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#244BFF]"
        >
          <Plus size={18} />
          New Transcription
        </Link>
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

      {/* Recording List */}
      <div className="space-y-4">

        {filteredRecordings.map((recording) => (
          <article
            key={recording.id}
            className="flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-5 shadow-sm sm:flex-nowrap"
          >

            {/* File Icon */}
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EAF1FF] text-[#155DFC]">
              {recording.type === "video" ? (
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
                {recording.fileName}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--mf-muted)]">

                <span className="flex items-center gap-1.5">
                  <Calendar size={14} />
                  {recording.date}
                </span>

                <span className="flex items-center gap-1.5">
                  <Clock size={14} />
                  {recording.duration}
                </span>

                <span className="rounded-full bg-[var(--mf-subtle)] px-3 py-1 capitalize">
                  {recording.type}
                </span>

                <span
                  className={`rounded-full px-3 py-1 font-medium ${
                    recording.status === "Completed"
                      ? "bg-green-50 text-green-600"
                      : recording.status === "Processing"
                      ? "bg-blue-50 text-blue-600"
                      : "bg-red-50 text-red-600"
                  }`}
                >
                  {recording.status}
                </span>

              </div>
            </div>

            {/* View Recording */}
            <Link
              href={`/ai-studio/${recording.id}`}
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
              href="/ai-studio"
              className="mt-5 flex items-center gap-2 rounded-xl bg-[#3B5BFF] px-5 py-2.5 text-sm font-medium text-white"
            >
              <Plus size={16} />
              New Transcription
            </Link>

          </div>
        )}

      </div>
    </div>
  );
}
