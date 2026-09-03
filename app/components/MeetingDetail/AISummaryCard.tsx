"use client";

import { Sparkles } from "lucide-react";
import type { ActionItem, Meeting } from "@/app/types";

type AISummaryCardProps = {
  meeting?: Meeting;
  onConvert?: (item: ActionItem) => void;
};

export default function AISummaryCard({ meeting, onConvert }: AISummaryCardProps) {
  const points =
    meeting?.summary?.points ??
    meeting?.keyPoints ?? [
      "Reviewed Q4 roadmap progress.",
      "Discussed authentication flow improvements.",
      "Assigned API review to Priya.",
      "Deadline remains Jul 15.",
    ];
  const actionItems: ActionItem[] =
    meeting?.actionItems ??
    (meeting?.summary?.actionItems ?? []).map((text, index) => ({
      id: `seed-${index}`,
      text,
      converted: false,
    }));

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-6 flex items-center gap-2 text-2xl font-semibold">
        <Sparkles size={22} className="text-blue-600" />
        AI Summary
      </h2>

      {meeting?.aiProcessing && (
        <p className="mb-4 text-sm text-blue-600">Generating transcript and summary...</p>
      )}

      <div className="space-y-4 text-gray-600 leading-7">
        {points.map((point) => (
          <p key={point}>• {point}</p>
        ))}
      </div>

      {meeting?.decisions && meeting.decisions.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 font-semibold text-gray-900">Decisions</h3>
          {meeting.decisions.map((item) => (
            <p key={item} className="text-gray-600">
              • {item}
            </p>
          ))}
        </div>
      )}

      {meeting?.transcript && meeting.transcript.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 font-semibold text-gray-900">Transcript</h3>
          <div className="space-y-2">
            {meeting.transcript.map((entry) => (
              <p key={entry.id} className="text-sm text-gray-600">
                <strong>{entry.name}</strong> {entry.time}: {entry.text}
              </p>
            ))}
          </div>
        </div>
      )}

      {actionItems.length > 0 && (
        <div className="mt-6 space-y-3">
          <h3 className="font-semibold text-gray-900">Action Items</h3>
          {actionItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-2xl border border-gray-100 p-3"
            >
              <span className="text-sm text-gray-700">{item.text}</span>
              <button
                type="button"
                disabled={item.converted}
                onClick={() => onConvert?.(item)}
                className="rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white disabled:bg-gray-300"
              >
                {item.converted ? "Converted" : "Convert to Task"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
