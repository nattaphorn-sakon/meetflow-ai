"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import type { Meeting } from "@/app/types";
import {
  api,
  type MeetingActionItemDto,
  type MeetingAiSummaryDto,
  type MeetingTranscriptDto,
} from "@/app/lib/api";
import CreateTaskModal from "@/app/components/task/CreateTaskModal";
import { formatMeetingDate, formatNotificationStamp } from "@/app/lib/time";
import { useAuth } from "@/app/context/AuthContext";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { assigneeCandidates } from "@/app/lib/assignee-options";
import { isoDateOnly } from "@/app/lib/ids";
import { toUserId } from "@/lib/user-id";

type AISummaryCardProps = {
  meeting?: Meeting;
  sessionDate?: string;
  sessionDates?: string[];
  onSessionDateChange?: (date: string) => void;
};

function matchAssigneeUserId(
  name: string | null,
  members: { userId?: number; name: string }[]
) {
  const wanted = (name || "").trim().toLowerCase();
  if (!wanted) return null;
  const matches = members.filter((member) => {
    const full = member.name.trim().toLowerCase();
    const parts = full.split(/\s+/);
    return (
      full === wanted ||
      parts[0] === wanted ||
      parts.includes(wanted) ||
      (wanted.length >= 3 && (full.includes(wanted) || wanted.includes(full)))
    );
  });
  const unique = [
    ...new Map(
      matches
        .map((member) => [toUserId(member.userId), member] as const)
        .filter((entry): entry is [number, (typeof matches)[number]] => Boolean(entry[0]))
    ).values(),
  ];
  return unique.length === 1 ? toUserId(unique[0].userId) : null;
}

export default function AISummaryCard({
  meeting,
  sessionDate,
  sessionDates = [],
  onSessionDateChange,
}: AISummaryCardProps) {
  const { user } = useAuth();
  const { createTask, directory, projects } = useApp();
  const { showToast } = useToast();
  const timezone = user?.timezone || "Asia/Bangkok";
  const [transcripts, setTranscripts] = useState<MeetingTranscriptDto[]>([]);
  const [summary, setSummary] = useState<MeetingAiSummaryDto | null>(null);
  const [actionItems, setActionItems] = useState<MeetingActionItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatingTasks, setGeneratingTasks] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);
  const [converting, setConverting] = useState<MeetingActionItemDto | null>(null);
  const [generatedTasks, setGeneratedTasks] = useState(false);
  const meetingId = meeting?.id;

  const project = useMemo(
    () => projects.find((item) => item.id === meeting?.projectId) ?? null,
    [meeting?.projectId, projects]
  );
  const members = useMemo(
    () => assigneeCandidates(directory, project),
    [directory, project]
  );

  const load = useCallback(() => {
    if (!meetingId) {
      return Promise.resolve().then(() => {
        setTranscripts([]);
        setSummary(null);
        setActionItems([]);
        setLoading(false);
      });
    }
    return Promise.all([
      api.meetingTranscripts(meetingId, sessionDate),
      api.meetingSummary(meetingId, sessionDate),
      api.meetingActionItems(meetingId, sessionDate),
    ]).then(([transcriptResult, summaryResult, actionResult]) => {
      if (transcriptResult.ok && transcriptResult.data) {
        setTranscripts(transcriptResult.data);
      }
      if (summaryResult.ok && summaryResult.data) {
        setSummary(summaryResult.data);
        setError(null);
      } else if (!summaryResult.ok) {
        setError(summaryResult.message || "Unable to load AI summary.");
      }
      if (actionResult.ok && actionResult.data) {
        setActionItems(actionResult.data);
        setTaskError(null);
      } else if (!actionResult.ok) {
        setTaskError(actionResult.message || "Unable to load action items.");
      }
      setLoading(false);
    });
  }, [meetingId, sessionDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const extractActionItems = async () => {
    if (!meeting?.id || generatingTasks) return false;
    setGeneratingTasks(true);
    setTaskError(null);
    const result = await api.generateMeetingActionItems(meeting.id, sessionDate);
    setGeneratingTasks(false);
    if (!result.ok || !result.data) {
      setTaskError(result.message || "Unable to generate action items.");
      return false;
    }
    setActionItems(result.data);
    setGeneratedTasks(true);
    return true;
  };

  const generate = async () => {
    if (!meeting?.id || generating || generatingTasks) return;
    setGenerating(true);
    setError(null);
    setTaskError(null);
    const result = await api.generateMeetingSummary(meeting.id, sessionDate);
    setGenerating(false);
    if (!result.ok || !result.data) {
      setError(result.message || "Unable to generate AI summary.");
      return;
    }
    setSummary(result.data);
    await extractActionItems();
  };

  const hasSummary = Boolean(summary?.summary?.trim());
  const hasTranscript = Boolean(summary?.has_transcript || transcripts.length > 0);
  const buttonLabel = hasSummary ? "Regenerate Summary" : "Generate AI Summary";
  const convertingAssigneeId = converting
    ? members.some((member) => toUserId(member.userId) === converting.assignee_user_id)
      ? converting.assignee_user_id
      : matchAssigneeUserId(converting.assignee_name, members)
    : null;

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <Sparkles size={22} className="text-blue-600" />
          AI Summary
        </h2>
        <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          {sessionDates.length > 0 && sessionDate ? (
            <>
              <label htmlFor="ai-summary-session-date" className="sr-only">
                Live date
              </label>
              <div className="relative h-10 w-full shrink-0 sm:w-48">
                <select
                  id="ai-summary-session-date"
                  value={sessionDate}
                  onChange={(event) => onSessionDateChange?.(event.target.value)}
                  className="h-full w-full appearance-none rounded-full border border-gray-200 bg-white px-4 pr-11 text-center text-sm font-semibold text-gray-700 outline-none focus:border-blue-500 sm:text-left"
                >
                  {sessionDates.map((date) => (
                    <option key={date} value={date}>
                      {formatMeetingDate(date)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden
                  size={16}
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-600"
                />
              </div>
            </>
          ) : null}
          <button
            type="button"
            disabled={generating || generatingTasks || loading || !hasTranscript}
            onClick={() => void generate()}
            className="h-10 w-full shrink-0 whitespace-nowrap rounded-full bg-blue-600 px-6 text-sm font-semibold text-white disabled:bg-gray-300 sm:w-auto sm:min-w-48"
          >
            {generating ? "Generating AI Summary..." : buttonLabel}
          </button>
        </div>
      </div>

      {generating ? (
        <p className="mb-4 text-sm text-blue-600">Generating AI Summary...</p>
      ) : null}

      {error ? (
        <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {summary?.stale && hasSummary ? (
        <div className="mb-4 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          New transcript is available. Regenerate summary to include it.
        </div>
      ) : null}

      {!hasTranscript && !loading ? (
        <p className="text-sm text-gray-500">
          No transcript is available for this meeting yet.
        </p>
      ) : null}

      {hasTranscript && !hasSummary && !generating && !loading ? (
        <p className="text-sm text-gray-500">
          Generate an AI Summary from the finalized meeting transcript.
        </p>
      ) : null}

      {hasSummary ? (
        <div className="space-y-4 text-[15px] leading-8 text-gray-700">
          {summary?.summary
            .split(/\n{2,}|\n/)
            .map((paragraph) => paragraph.trim())
            .filter(Boolean)
            .map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 24)}`} className="whitespace-pre-wrap">
                {paragraph}
              </p>
            ))}
          {summary?.generated_at ? (
            <p className="pt-2 text-xs text-gray-400">
              Generated at: {formatNotificationStamp(summary.generated_at, timezone)}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-6">
        <h3 className="mb-2 font-semibold text-gray-900">Action Items</h3>

        {generatingTasks ? (
          <p className="mb-3 text-sm text-blue-600">Generating action items...</p>
        ) : null}

        {taskError ? (
          <div className="mb-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            {taskError}
            {hasTranscript && !generating && !generatingTasks ? (
              <button
                type="button"
                onClick={() => void extractActionItems()}
                className="ml-2 text-sm font-medium text-red-700 underline-offset-2 hover:underline"
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : null}

        {!generatingTasks && !generating && actionItems.length === 0 && !loading ? (
          <p className="text-sm text-gray-500">
            {!hasTranscript ? (
              "No transcript is available for this meeting yet."
            ) : generatedTasks || hasSummary ? (
              <>
                No action items were detected in this meeting.
                {!generating ? (
                  <button
                    type="button"
                    onClick={() => void extractActionItems()}
                    className="ml-2 text-sm text-gray-400 transition hover:text-blue-600"
                  >
                    Retry
                  </button>
                ) : null}
              </>
            ) : (
              "Action items will appear after an AI Summary is generated."
            )}
          </p>
        ) : null}

        {actionItems.length > 0 ? (
          <div className="space-y-2">
            {actionItems.map((item) => {
              const converted = Boolean(item.converted_task_id);
              return (
                <div
                  key={item.id}
                  className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-gray-200 px-4 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-medium text-gray-900">
                      {item.title}
                    </p>
                    {item.assignee_name || item.due_date ? (
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                        {item.assignee_name ? (
                          <span>Assigned to {item.assignee_name}</span>
                        ) : null}
                        {item.due_date ? (
                          <span>Due {formatMeetingDate(isoDateOnly(item.due_date))}</span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  {converted ? (
                    <span className="shrink-0 text-sm font-semibold text-emerald-600">
                      ✓ Converted
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConverting(item)}
                      className="shrink-0 rounded-full bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white"
                    >
                      Convert to Task
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      {converting ? (
        <CreateTaskModal
          key={converting.id}
          isOpen
          onClose={() => setConverting(null)}
          members={members}
          projectLabel={meeting?.project}
          showDescription
          showStatus
          defaults={{
            title: converting.title,
            description: converting.description || "",
            assigneeUserId: convertingAssigneeId,
            dueDate: isoDateOnly(converting.due_date),
            status: "To Do",
          }}
          onCreateTask={async (task) => {
            const projectId = meeting?.projectId;
            if (!projectId) {
              showToast("This meeting has no project.", "error");
              return false;
            }
            if (!task.assignee?.userId) {
              showToast("Select an assignee.", "error");
              return false;
            }
            try {
              const created = await createTask({
                title: task.title,
                description: task.description,
                projectId,
                assignee: task.assignee,
                priority: task.priority,
                due: task.dueDate,
                status: task.status,
              });
              const marked = await api.markActionItemConverted(
                meeting.id,
                converting.id,
                created.id
              );
              if (!marked.ok || !marked.data) {
                showToast(
                  marked.message || "Task created, but the action item could not be marked converted.",
                  "error"
                );
                setActionItems((current) =>
                  current.map((item) =>
                    item.id === converting.id
                      ? { ...item, converted_task_id: created.id }
                      : item
                  )
                );
                return true;
              }
              setActionItems((current) =>
                current.map((item) =>
                  item.id === converting.id ? marked.data! : item
                )
              );
              showToast("Task created");
              return true;
            } catch (createError) {
              showToast(
                createError instanceof Error
                  ? createError.message
                  : "Unable to create task.",
                "error"
              );
              return false;
            }
          }}
        />
      ) : null}
    </div>
  );
}
