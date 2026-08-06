import {
  Calendar,
  Clock3,
  FolderKanban,
  Sparkles,
} from "lucide-react";

import { meetings } from "@/app/data/meetings";

type MeetingInfoProps = {
  meeting: (typeof meetings)[number];
};

export default function MeetingInfo({
  meeting,
}: MeetingInfoProps) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <h2 className="mb-6 text-2xl font-semibold">
        Meeting Information
      </h2>

      <div className="grid grid-cols-2 gap-6">

        <div className="space-y-5">

          <div className="flex items-center gap-3">

            <Calendar
              size={20}
              className="text-blue-600"
            />

            <div>

              <p className="text-sm text-gray-500">
                Date
              </p>

              <p className="font-medium">
                {meeting.date}
              </p>

            </div>

          </div>

          <div className="flex items-center gap-3">

            <Clock3
              size={20}
              className="text-blue-600"
            />

            <div>

              <p className="text-sm text-gray-500">
                Time
              </p>

              <p className="font-medium">
                {meeting.time}
              </p>

            </div>

          </div>

        </div>

        <div className="space-y-5">

          <div className="flex items-center gap-3">

            <FolderKanban
              size={20}
              className="text-blue-600"
            />

            <div>

              <p className="text-sm text-gray-500">
                Project
              </p>

              <p className="font-medium">
                {meeting.project}
              </p>

            </div>

          </div>

          <div className="flex items-center gap-3">

            <Sparkles
              size={20}
              className="text-blue-600"
            />

            <div>

              <p className="text-sm text-gray-500">
                AI Features
              </p>

              <p className="font-medium">
                {meeting.ai
                  ? "Enabled"
                  : "Disabled"}
              </p>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}