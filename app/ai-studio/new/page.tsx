
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import {
  UploadCloud,
  History,
  Video,
  Music,
  X,
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AudioLines,
  FileText,
} from "lucide-react";

import { useApp } from "@/app/context/AppContext";

const MAX_FILE_BYTES = 100 * 1024 * 1024;

type ProcessingStage =
  | "idle"
  | "uploading"
  | "transcribing"
  | "analyzing"
  | "completed"
  | "failed";

const PROCESS_STEPS = [
  {
    title: "Uploading Recording",
    description: "Saving your video or audio file",
    icon: UploadCloud,
  },
  {
    title: "Audio Extraction & Transcription",
    description: "FFmpeg and Faster-Whisper",
    icon: AudioLines,
  },
  {
    title: "AI Summary & Action Items",
    description: "Analyzing your transcript with Gemini AI",
    icon: Sparkles,
  },
  {
    title: "Completed",
    description: "Your recording is ready",
    icon: CheckCircle2,
  },
];

async function readApiResponse(response: Response) {
  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    throw new Error(
      typeof result?.message === "string"
        ? result.message
        : typeof result?.error === "string"
          ? result.error
          : "Unable to process recording."
    );
  }

  return result.data;
}

export default function AIStudioPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const { activeWorkspaceId } = useApp();

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const [stage, setStage] =
    useState<ProcessingStage>("idle");

  const [currentStep, setCurrentStep] = useState(0);

  const [uploadedId, setUploadedId] =
    useState<number | null>(null);

  const processingRef = useRef(false);

  const locked =
    uploading || uploadedId !== null;

  const selectFile = (selected?: File) => {
    if (!selected || locked) return;

    if (!/\.(mp4|mov|webm|mp3|wav|m4a)$/i.test(selected.name)) {
      setError("Unsupported file format.");
      return;
    }

    if (selected.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    if (selected.size > MAX_FILE_BYTES) {
      setError("File size must be 100 MB or smaller.");
      return;
    }

    setError("");
    setStage("idle");
    setFile(selected);

    setTitle(
      selected.name
        .replace(/\.[^.]+$/, "")
        .slice(0, 200)
    );
  };

  const removeFile = () => {
    if (locked) return;

    setFile(null);
    setTitle("");
    setError("");
    setStage("idle");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  // Upload and process automatically
  const handleUpload = async () => {
    if (
      processingRef.current ||
      uploading ||
      uploadedId !== null
    ) {
      return;
    }

    setError("");

    if (!file) {
      setError("Please choose a video or audio file.");
      return;
    }

    const workspaceId = Number(activeWorkspaceId);

    if (
      !Number.isInteger(workspaceId) ||
      workspaceId <= 0
    ) {
      setError("Please select a workspace first.");
      return;
    }

    if (!title.trim()) {
      setError("Please enter a recording title.");
      return;
    }

    if (title.trim().length > 200) {
      setError("Recording title is too long.");
      return;
    }

    processingRef.current = true;

    setUploading(true);
    setStage("uploading");
    setCurrentStep(0);

    let mediaId: number | null = null;

    try {
      // STEP 1: Upload recording
      const formData = new FormData();

      formData.append("file", file);

      formData.append(
        "title",
        title.trim()
      );

      formData.append(
        "workspace_id",
        String(workspaceId)
      );

      const uploadResponse = await fetch(
        "/api/ai-studio",
        {
          method: "POST",
          body: formData,
          credentials: "same-origin",
        }
      );

      const uploadData =
        await readApiResponse(uploadResponse);

      const newMediaId = Number(
        uploadData?.media_id
      );

      if (
        !Number.isInteger(newMediaId) ||
        newMediaId <= 0
      ) {
        throw new Error(
          "Invalid recording ID."
        );
      }

      mediaId = newMediaId;

      setUploadedId(mediaId);

      // STEP 2: FFmpeg and Faster-Whisper
      setStage("transcribing");
      setCurrentStep(1);

      const transcriptResponse = await fetch(
        `/api/ai-studio/${mediaId}/process`,
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      const transcriptData =
        await readApiResponse(
          transcriptResponse
        );

      if (
        Number(transcriptData?.media_id) !== mediaId ||
        Number(transcriptData?.workspace_id) !== workspaceId ||
        transcriptData?.status !== "completed" ||
        !transcriptData?.transcript?.trim()
      ) {
        throw new Error(
          "Transcription was not completed."
        );
      }

      // STEP 3: Gemini summary and action items
      setStage("analyzing");
      setCurrentStep(2);

      const analysisResponse = await fetch(
        `/api/ai-studio/${mediaId}/analysis`,
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      const analysisData =
        await readApiResponse(
          analysisResponse
        );

      if (
        Number(analysisData?.media_id) !== mediaId ||
        !analysisData?.summary
      ) {
        throw new Error(
          "AI analysis was not completed."
        );
      }

      // STEP 4: Open completed recording
      setStage("completed");
      setCurrentStep(3);

      router.replace(
        `/ai-studio/${mediaId}`
      );

    } catch (err) {
      setStage("failed");

      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong.";

      if (mediaId !== null) {
        setError(
          `Your recording has been saved. ${message} Open the recording to retry processing.`
        );
      } else {
        setError(message);
      }

    } finally {
      setUploading(false);
      processingRef.current = false;
    }
  };

  const buttonLabel =
    stage === "uploading"
      ? "Uploading..."
      : stage === "transcribing"
        ? "Transcribing..."
        : stage === "analyzing"
          ? "Generating AI Analysis..."
          : stage === "completed"
            ? "Completed"
            : uploadedId !== null
              ? "Recording Saved"
              : "Upload & Process";

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        {uploading ? (
          <span className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-[var(--mf-border)] px-5 py-2.5 text-sm text-[var(--mf-muted)] opacity-50">
            <History size={18} />
            History
          </span>
        ) : (
          <Link
            href="/ai-studio/history"
            className="flex items-center gap-2 rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-5 py-2.5 text-sm font-medium text-[var(--mf-text)] transition hover:bg-[var(--mf-subtle)]"
          >
            <History size={18} />
            History
          </Link>
        )}

      </div>

      {/* Upload Card */}
      <section className="rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-5 sm:p-6">

        <h2 className="text-lg font-semibold text-[var(--mf-text)]">
          New Transcription
        </h2>

        <p className="mt-1 text-sm text-[var(--mf-muted)]">
          Upload a video or audio file to generate
          a transcript, AI summary and action items.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".mp4,.mov,.webm,.mp3,.wav,.m4a"
          className="hidden"
          disabled={locked}
          onChange={(event) =>
            selectFile(event.target.files?.[0])
          }
        />

        {/* Drag and Drop */}
        <div
          onDragOver={(event) => {
            event.preventDefault();

            if (!locked) {
              setDragging(true);
            }
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);

            if (!locked) {
              selectFile(
                event.dataTransfer.files[0]
              );
            }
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

          <p className="mt-1 text-xs text-[var(--mf-muted)]">
            Maximum file size: 100 MB
          </p>

          <button
            type="button"
            disabled={locked}
            onClick={() => inputRef.current?.click()}
            className="mt-5 rounded-xl bg-[#3B5BFF] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#244BFF] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Browse Files
          </button>

        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600"
          >

            <div className="flex items-start gap-2">

              <AlertCircle
                size={18}
                className="shrink-0"
              />

              <span>{error}</span>

            </div>

            {uploadedId !== null && (
              <Link
                href={`/ai-studio/${uploadedId}`}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600"
              >
                <FileText size={16} />
                Open Recording
              </Link>
            )}

          </div>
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
              disabled={locked}
              onClick={removeFile}
              aria-label="Remove file"
              className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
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
            maxLength={200}
            disabled={locked}
            onChange={(event) =>
              setTitle(event.target.value)
            }
            placeholder="Enter recording title"
            className="mt-2 h-11 w-full rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-4 text-sm text-[var(--mf-text)] outline-none focus:border-[#3B5BFF] disabled:opacity-50"
          />

        </div>

        {/* AI Processing Progress */}
        {stage !== "idle" && (

          <div
            role="status"
            className="mt-6 rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-5"
          >

            <div className="flex items-center gap-3">

              {stage === "failed" ? (
                <AlertCircle
                  size={22}
                  className="text-red-500"
                />
              ) : stage === "completed" ? (
                <CheckCircle2
                  size={22}
                  className="text-green-600"
                />
              ) : (
                <Loader2
                  size={22}
                  className="animate-spin text-[#3B5BFF]"
                />
              )}

              <h3 className="text-sm font-semibold text-[var(--mf-text)]">

                {stage === "failed"
                  ? "Processing interrupted"
                  : stage === "completed"
                    ? "Processing completed"
                    : "Processing your recording"}

              </h3>

            </div>

            <p className="mt-2 text-xs text-[var(--mf-muted)]">

              {stage === "failed"
                ? "Review the error message and retry."
                : stage === "completed"
                  ? "Opening your recording..."
                  : "Please keep this page open while AI processes your recording."}

            </p>

            <div className="mt-6 space-y-5">

              {PROCESS_STEPS.map((step, index) => {

                const completed =
                  stage === "completed" ||
                  index < currentStep;

                const active =
                  uploading &&
                  index === currentStep &&
                  stage !== "completed";

                const failed =
                  stage === "failed" &&
                  index === currentStep;

                const Icon = step.icon;

                return (
                  <div
                    key={step.title}
                    className="flex items-center gap-3"
                  >

                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        completed
                          ? "bg-green-50 text-green-600"
                          : failed
                            ? "bg-red-50 text-red-500"
                            : active
                              ? "bg-blue-50 text-[#3B5BFF]"
                              : "bg-[var(--mf-subtle)] text-[var(--mf-muted)]"
                      }`}
                    >

                      {completed ? (
                        <CheckCircle2 size={21} />
                      ) : failed ? (
                        <AlertCircle size={21} />
                      ) : active ? (
                        <Loader2
                          size={21}
                          className="animate-spin"
                        />
                      ) : (
                        <Icon size={21} />
                      )}

                    </div>

                    <div className="min-w-0 flex-1">

                      <p className="text-sm font-medium text-[var(--mf-text)]">
                        {step.title}
                      </p>

                      <p className="mt-1 text-xs text-[var(--mf-muted)]">
                        {step.description}
                      </p>

                    </div>

                    <span
                      className={`shrink-0 text-xs font-medium ${
                        completed
                          ? "text-green-600"
                          : failed
                            ? "text-red-500"
                            : active
                              ? "text-[#3B5BFF]"
                              : "text-[var(--mf-muted)]"
                      }`}
                    >

                      {completed
                        ? "Done"
                        : failed
                          ? "Failed"
                          : active
                            ? "Processing"
                            : "Pending"}

                    </span>

                  </div>
                );
              })}

            </div>

          </div>
        )}

        {/* Footer */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--mf-border)] pt-5">

          <div className="max-w-xl space-y-1">

            <p className="text-xs text-[var(--mf-muted)]">
              Transcription, summary and action items
              will be generated automatically.
            </p>

            <p className="text-xs text-[var(--mf-muted)]">
              The transcript will be sent to Gemini AI
              for analysis. Only upload recordings you
              are authorized to process.
            </p>

          </div>

          <button
            type="button"
            onClick={handleUpload}
            disabled={
              !file ||
              !title.trim() ||
              !activeWorkspaceId ||
              locked
            }
            className="flex items-center gap-2 rounded-xl bg-[#3B5BFF] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#244BFF] disabled:cursor-not-allowed disabled:opacity-50"
          >

            {uploading ? (
              <Loader2
                size={17}
                className="animate-spin"
              />
            ) : (
              <Sparkles size={17} />
            )}

            {buttonLabel}

          </button>

        </div>

      </section>

    </div>
  );
}
