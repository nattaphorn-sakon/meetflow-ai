
"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  UploadCloud,
  History,
  Video,
  Music,
  X,
  Sparkles,
} from "lucide-react";

export default function AIStudioPage() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const selectFile = (selected?: File) => {
    if (!selected) return;

    if (!/\.(mp4|mov|webm|mp3|wav|m4a)$/i.test(selected.name)) {
      setError("Unsupported file format.");
      return;
    }

    setError("");
    setFile(selected);
    setTitle(selected.name.replace(/\.[^.]+$/, ""));
  };

  const removeFile = () => {
    setFile(null);
    setTitle("");
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
       

        <Link
          href="/ai-studio/history"
          className="flex items-center gap-2 rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-5 py-2.5 text-sm font-medium text-[var(--mf-text)] transition hover:bg-[var(--mf-subtle)]"
        >
          <History size={18} />
          History
        </Link>
      </div>

      {/* Upload Card */}
      <section className="rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-5 sm:p-6">

        <h2 className="text-lg font-semibold text-[var(--mf-text)]">
          New Transcription
        </h2>

        <p className="mt-1 text-sm text-[var(--mf-muted)]">
          Upload a video or audio file to get started.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".mp4,.mov,.webm,.mp3,.wav,.m4a"
          className="hidden"
          onChange={(event) =>
            selectFile(event.target.files?.[0])
          }
        />

        {/* Drag and Drop */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            selectFile(event.dataTransfer.files[0]);
          }}
          className={`mt-6 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
            dragging
              ? "border-[#3B5BFF] bg-[#EAF1FF]"
              : "border-[var(--mf-border)] bg-[var(--mf-subtle)]"
          }`}
        >

          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF1FF]">
            <UploadCloud
              size={30}
              className="text-[#3B5BFF]"
            />
          </div>

          <h3 className="mt-4 font-semibold text-[var(--mf-text)]">
            Drag and drop your file here
          </h3>

          <p className="mt-2 text-sm text-[var(--mf-muted)]">
            MP4, MOV, WEBM, MP3, WAV, M4A
          </p>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-5 rounded-xl bg-[#3B5BFF] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#244BFF]"
          >
            Browse Files
          </button>

        </div>

        {error && (
          <p className="mt-3 text-sm text-red-500">
            {error}
          </p>
        )}

        {/* Selected File */}
        {file && (
          <div className="mt-4 flex items-center gap-4 rounded-xl border border-[var(--mf-border)] p-4">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EAF1FF] text-[#3B5BFF]">
              {/\.(mp4|mov|webm)$/i.test(file.name) ? (
                <Video size={22} />
              ) : (
                <Music size={22} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--mf-text)]">
                {file.name}
              </p>

              <p className="mt-1 text-xs text-[var(--mf-muted)]">
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>

            <button
              type="button"
              onClick={removeFile}
              aria-label="Remove file"
              className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
            >
              <X size={18} />
            </button>

          </div>
        )}

        {/* Recording Title */}
        <div className="mt-6">
          <label
            htmlFor="recording-title"
            className="text-sm font-medium text-[var(--mf-text)]"
          >
            Recording title
          </label>

          <input
            id="recording-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Enter recording title"
            className="mt-2 h-11 w-full rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-4 text-sm text-[var(--mf-text)] outline-none focus:border-[#3B5BFF]"
          />
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end border-t border-[var(--mf-border)] pt-5">

          <button
            type="button"
            disabled
            title="Transcription API is not connected yet"
            className="flex cursor-not-allowed items-center gap-2 rounded-xl bg-[#3B5BFF] px-6 py-3 text-sm font-semibold text-white opacity-50"
          >
            <Sparkles size={17} />
            Start Transcription
          </button>

        </div>

      </section>
    </div>
  );
}
