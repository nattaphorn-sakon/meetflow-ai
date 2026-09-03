"use client";

import { Sparkles, Check } from "lucide-react";

type AISummaryCardProps = {
  enabled?: boolean;
  onChange?: (enabled: boolean) => void;
};

export default function AISummaryCard({
  enabled = true,
  onChange,
}: AISummaryCardProps) {

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      {/* Header */}
      <div className="flex items-start justify-between">

        <div>

          <div className="flex items-center gap-2">
            <Sparkles
              size={20}
              className="text-blue-600"
            />

            <h2 className="text-2xl font-semibold">
              AI Summary
            </h2>
          </div>

          <p className="mt-3 text-gray-500">
            Auto-generate meeting summary,
            key points, and action items
          </p>

        </div>

        {/* Toggle */}

        <button
          type="button"
          onClick={() => onChange?.(!enabled)}
          className={`relative h-8 w-14 rounded-full transition ${
            enabled ? "bg-blue-600" : "bg-gray-300"
          }`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full bg-white transition ${
              enabled
                ? "right-1"
                : "left-1"
            }`}
          />
        </button>

      </div>

      <div className="my-6 border-t" />

      {/* Features */}

      <div className="space-y-4">

        {[
          "Live transcription",
          "Auto key points",
          "Task generation",
          "Action items",
        ].map((item) => (
          <div
            key={item}
            className="flex items-center gap-3"
          >
            <Check
              size={18}
              className="text-green-500"
            />

            <span className="text-gray-700">
              {item}
            </span>
          </div>
        ))}

      </div>

    </div>
  );
}