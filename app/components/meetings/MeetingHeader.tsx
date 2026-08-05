import { Plus } from "lucide-react";
import Link from "next/link";

export default function MeetingHeader() {
  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-4xl font-bold text-gray-900">
          Meetings
        </h1>

        <p className="mt-2 text-lg text-gray-500">
          4 upcoming · 3 past meetings
        </p>
      </div>

      <Link
  href="/meetings/new"
  className="flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 font-medium text-white transition hover:bg-blue-700"
>
  <Plus size={18} />
  Schedule Meeting
</Link>
    </div>
  );
}