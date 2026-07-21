import {
  Video,
  CheckCircle2,
} from "lucide-react";

const meetings = [
  {
    title: "Q4 Product Roadmap",
    time: "Today, 10:00 AM · 45 min · 6 participants",
    status: "completed",
    ai: true,
  },
  {
    title: "Design Review Sprint 12",
    time: "Today, 2:00 PM · 30 min · 4 participants",
    status: "upcoming",
    ai: true,
  },
  {
    title: "Investor Weekly Update",
    time: "Yesterday, 3:30 PM · 60 min · 8 participants",
    status: "completed",
    ai: false,
  },
  {
    title: "Engineering Standup",
    time: "Yesterday, 9:00 AM · 15 min · 12 participants",
    status: "completed",
    ai: true,
  },
];

export default function RecentMeetings() {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">

      <div className="mb-5 flex items-center justify-between">

        <h2 className="text-xl font-semibold text-[#111827]">
          Recent Meetings
        </h2>

        <button className="text-sm font-semibold text-[#3B5BFF] transition hover:text-[#244BFF]">
          View all 
        </button>

      </div>

      <div className="divide-y divide-[#E5E7EB]">

        {meetings.map((meeting) => (

          <div
            key={meeting.title}
            className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0"
          >

            <div className="flex items-center gap-3.5">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF1FF]">
                <Video size={18} className="text-[#3B5BFF]" />
              </div>

              <div>

                <h3 className="text-base font-medium text-[#111827]">
                  {meeting.title}
                </h3>

                <p className="text-sm text-gray-500">
                  {meeting.time}
                </p>

              </div>

            </div>

            <div className="flex shrink-0 items-center gap-2">

              {meeting.ai && (

                <div className="flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">

                  AI

                  <CheckCircle2 size={13} />

                </div>

              )}

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                  meeting.status === "completed"
                    ? "bg-green-50 text-green-700"
                    : "bg-blue-50 text-blue-700"
                }`}
              >
                {meeting.status}
              </span>

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}
