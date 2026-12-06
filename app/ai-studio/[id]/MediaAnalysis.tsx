
"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Sparkles,
  ListChecks,
  Loader2,
  AlertCircle,
  CheckCircle2,
  UserRound,
  CalendarDays,
  ClipboardCheck,
} from "lucide-react";

type Summary = {
  summary_id: number;
  summary: string;
  key_points: string[];
  decisions: string[];
  next_steps: string[];
  generated_at: string;
};

type ActionItem = {
  action_item_id: number;
  title: string;
  description: string | null;
  suggested_assignee_name: string | null;
  suggested_assignee_user_id: number | null;
  suggested_due_date: string | null;
  converted_task_id: number | null;
};

type Analysis = {
  media_id: number;
  summary: Summary | null;
  action_items: ActionItem[];
};

type Props = {
  mediaId: number;
  hasTranscript: boolean;
};

const cardClass =
  "rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-5 sm:p-6";

// Read or generate AI analysis
async function requestAnalysis(
  mediaId: number,
  method: "GET" | "POST",
  signal?: AbortSignal
): Promise<Analysis> {
  const response = await fetch(
    `/api/ai-studio/${mediaId}/analysis`,
    {
      method,
      cache: "no-store",
      credentials: "same-origin",
      signal,
    }
  );

  const result = await response.json()
    .catch(() => null);

  if (!response.ok || !result?.success) {
    throw new Error(
      typeof result?.message === "string"
        ? result.message
        : typeof result?.error === "string"
          ? result.error
          : "Unable to analyze recording."
    );
  }

  if (
    !result.data ||
    Number(result.data.media_id) !== mediaId
  ) {
    throw new Error(
      "Invalid AI analysis response."
    );
  }

  return result.data;
}

// Summary list component
function SummaryList({
  title,
  items,
  emptyText,
}: {
  title: string;
  items: string[];
  emptyText: string;
}) {
  return (
    <div className="space-y-3">

      <h3 className="text-sm font-semibold text-[var(--mf-text)]">
        {title}
      </h3>

      {items.length > 0 ? (

        <ul className="space-y-2">

          {items.map((item, index) => (

            <li
              key={index}
              className="flex items-start gap-2 text-sm leading-relaxed text-[var(--mf-text)]"
            >

              <CheckCircle2
                size={16}
                className="mt-0.5 shrink-0 text-[#155DFC]"
              />

              <span>{item}</span>

            </li>

          ))}

        </ul>

      ) : (

        <p className="text-sm text-[var(--mf-muted)]">
          {emptyText}
        </p>

      )}

    </div>
  );
}

export default function MediaAnalysis({
  mediaId,
  hasTranscript,
}: Props) {

  const [analysis, setAnalysis] =
    useState<Analysis | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [generating, setGenerating] =
    useState(false);

  const [error, setError] =
    useState("");

  const generatingRef = useRef(false);

  // Load saved analysis from database
  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalysis() {

      setLoading(true);
      setError("");
      setAnalysis(null);

      try {
        const data = await requestAnalysis(
          mediaId,
          "GET",
          controller.signal
        );

        if (!controller.signal.aborted) {
          setAnalysis(data);
        }

      } catch (err) {

        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load AI analysis."
        );

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    }

    void loadAnalysis();

    return () => controller.abort();

  }, [mediaId]);

  // Generate summary and action items together
  const handleGenerate = async () => {

    if (
      !hasTranscript ||
      generatingRef.current ||
      analysis?.summary
    ) {
      return;
    }

    generatingRef.current = true;

    setGenerating(true);
    setError("");

    try {

      const data = await requestAnalysis(
        mediaId,
        "POST"
      );

      if (!data.summary) {
        throw new Error(
          "AI analysis was not completed."
        );
      }

      setAnalysis(data);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate AI analysis."
      );

    } finally {

      generatingRef.current = false;

      setGenerating(false);

    }
  };

  const summary = analysis?.summary;

  const actionItems =
    analysis?.action_items || [];

  const busy = loading || generating;

  return (
    <>

      {/* AI Summary */}
      <section className={cardClass}>

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--mf-text)]">

            <Sparkles
              size={20}
              className="text-[#155DFC]"
            />

            AI Summary

          </h2>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={
              !hasTranscript ||
              busy ||
              Boolean(summary)
            }
            className="flex items-center gap-2 rounded-xl bg-[#155DFC] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#1249D8] disabled:cursor-not-allowed disabled:opacity-50"
          >

            {busy ? (

              <Loader2
                size={16}
                className="animate-spin"
              />

            ) : summary ? (

              <CheckCircle2 size={16} />

            ) : (

              <Sparkles size={16} />

            )}

            {loading
              ? "Loading..."
              : generating
                ? "Generating..."
                : summary
                  ? "Generated"
                  : error
                    ? "Retry Analysis"
                    : "Generate Summary & Actions"}

          </button>

        </div>

        {/* Loading */}
        {busy ? (

          <div
            role="status"
            className="mt-5 flex flex-col items-center justify-center rounded-xl bg-[var(--mf-subtle)] px-4 py-12 text-center"
          >

            <Loader2
              size={36}
              className="animate-spin text-[#155DFC]"
            />

            <h3 className="mt-4 text-sm font-semibold text-[var(--mf-text)]">

              {generating
                ? "Analyzing your recording..."
                : "Loading AI analysis..."}

            </h3>

            <p className="mt-2 text-sm text-[var(--mf-muted)]">

              {generating
                ? "AI is generating your summary and extracting action items."
                : "Retrieving saved results."}

            </p>

          </div>

        ) : summary ? (

          <div className="mt-6 space-y-6">

            {/* Overview */}
            <div className="space-y-3">

              <h3 className="text-sm font-semibold text-[var(--mf-text)]">
                Overview
              </h3>

              <div className="rounded-xl bg-[var(--mf-subtle)] p-4">

                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--mf-text)]">
                  {summary.summary}
                </p>

              </div>

            </div>

            <SummaryList
              title="Key Points"
              items={summary.key_points}
              emptyText="No key points identified."
            />

            <div className="border-t border-[var(--mf-border)]" />

            <SummaryList
              title="Decisions"
              items={summary.decisions}
              emptyText="No decisions identified."
            />

            <div className="border-t border-[var(--mf-border)]" />

            <SummaryList
              title="Next Steps"
              items={summary.next_steps}
              emptyText="No next steps identified."
            />

            <p className="text-xs leading-relaxed text-[var(--mf-muted)]">
              AI-generated content may contain errors.
              Please review important information.
            </p>

          </div>

        ) : (

          <div className="mt-5 rounded-xl border border-dashed border-[var(--mf-border)] px-4 py-10 text-center">

            <Sparkles
              size={32}
              className="mx-auto text-[#155DFC]"
            />

            <h3 className="mt-4 text-sm font-semibold text-[var(--mf-text)]">
              No summary available yet
            </h3>

            <p className="mt-2 text-sm text-[var(--mf-muted)]">

              {hasTranscript
                ? "Generate a summary and action items from your transcript."
                : "Transcribe your recording before generating an AI summary."}

            </p>

          </div>

        )}

        {/* Error message */}
        {error && (

          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600"
          >

            <AlertCircle
              size={20}
              className="shrink-0"
            />

            {error}

          </div>

        )}

      </section>

      {/* Action Items */}
      <section className={cardClass}>

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--mf-text)]">

            <ListChecks
              size={20}
              className="text-[#155DFC]"
            />

            Action Items

          </h2>

          {summary && (

            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#155DFC]">

              {actionItems.length}{" "}
              {actionItems.length === 1
                ? "task"
                : "tasks"}

            </span>

          )}

        </div>

        {busy ? (

          <div className="mt-5 flex flex-col items-center justify-center rounded-xl bg-[var(--mf-subtle)] px-4 py-10 text-center">

            <Loader2
              size={32}
              className="animate-spin text-[#155DFC]"
            />

            <h3 className="mt-4 text-sm font-semibold text-[var(--mf-text)]">

              {generating
                ? "Extracting action items..."
                : "Loading action items..."}

            </h3>

          </div>

        ) : summary && actionItems.length > 0 ? (

          <div className="mt-5 space-y-4">

            {actionItems.map((item) => (

              <div
                key={item.action_item_id}
                className="rounded-xl border border-[var(--mf-border)] p-4"
              >

                <div className="flex items-start gap-3">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#155DFC]">

                    <ClipboardCheck size={20} />

                  </div>

                  <div className="min-w-0 flex-1">

                    <h3 className="break-words text-sm font-semibold text-[var(--mf-text)]">
                      {item.title}
                    </h3>

                    {item.description && (

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--mf-muted)]">
                        {item.description}
                      </p>

                    )}

                  </div>

                </div>

                {/* Assignee and deadline */}
                <div className="mt-4 flex flex-wrap gap-3">

                  <span className="flex items-center gap-2 rounded-lg bg-[var(--mf-subtle)] px-3 py-2 text-xs text-[var(--mf-muted)]">

                    <UserRound size={14} />

                    {item.suggested_assignee_name ||
                      "Unassigned"}

                  </span>

                  <span className="flex items-center gap-2 rounded-lg bg-[var(--mf-subtle)] px-3 py-2 text-xs text-[var(--mf-muted)]">

                    <CalendarDays size={14} />

                    {item.suggested_due_date ||
                      "No due date"}

                  </span>

                </div>

                <div className="mt-4 flex justify-end">

                  <button
                    type="button"
                    disabled
                    title={
                      item.converted_task_id
                        ? "Already converted"
                        : "Task conversion is not connected yet."
                    }
                    className="flex cursor-not-allowed items-center gap-2 rounded-xl bg-[#155DFC] px-4 py-2 text-xs font-semibold text-white opacity-50"
                  >

                    <ClipboardCheck size={15} />

                    {item.converted_task_id
                      ? "Converted"
                      : "Convert to Task"}

                  </button>

                </div>

              </div>

            ))}

          </div>

        ) : summary ? (

          <div className="mt-5 flex flex-col items-center justify-center rounded-xl bg-[var(--mf-subtle)] px-4 py-10 text-center">

            <ClipboardCheck
              size={36}
              className="text-[#155DFC]"
            />

            <h3 className="mt-4 text-sm font-semibold text-[var(--mf-text)]">
              No action items found
            </h3>

            <p className="mt-2 text-sm text-[var(--mf-muted)]">
              No genuine work assignments or required
              follow-ups were identified in this recording.
            </p>

          </div>

        ) : (

          <div className="mt-5 rounded-xl border border-dashed border-[var(--mf-border)] px-4 py-10 text-center">

            <ListChecks
              size={32}
              className="mx-auto text-[#155DFC]"
            />

            <h3 className="mt-4 text-sm font-semibold text-[var(--mf-text)]">
              No action items available yet
            </h3>

            <p className="mt-2 text-sm text-[var(--mf-muted)]">
              Generate AI analysis to extract action items.
            </p>

          </div>

        )}

      </section>

    </>
  );
}
