import { Sparkles } from "lucide-react";

export default function AISummaryCard() {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <h2 className="mb-6 flex items-center gap-2 text-2xl font-semibold">
        <Sparkles
          size={22}
          className="text-blue-600"
        />
        AI Summary
      </h2>

      <div className="space-y-4 text-gray-600 leading-7">

        <p>
          • Reviewed Q4 roadmap progress.
        </p>

        <p>
          • Discussed authentication flow improvements.
        </p>

        <p>
          • Assigned API review to Priya.
        </p>

        <p>
          • Deadline remains Jul 15.
        </p>

      </div>

    </div>
  );
}