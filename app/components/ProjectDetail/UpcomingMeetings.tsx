import { projects } from "@/app/data/projects";
import { Video } from "lucide-react";

type UpcomingMeetingsProps = {
  project: (typeof projects)[number];
};

export default function UpcomingMeetings({
  project,
}: UpcomingMeetingsProps) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold">
          Upcoming Meetings
        </h2>

        <button className="text-blue-600 hover:text-blue-700">
          View All
        </button>
      </div>

      <div className="space-y-4">
        {project.meetings.map((meeting) => (
          <div
            key={meeting.title}
            className="rounded-2xl border border-gray-100 p-4 transition hover:bg-gray-50"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                <Video size={18} className="text-blue-600" />
              </div>

              <div className="flex-1">
                <h3 className="font-medium text-gray-900">
                  {meeting.title}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {meeting.time}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}