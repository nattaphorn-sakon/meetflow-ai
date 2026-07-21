import {
  Zap,
  ClipboardCheck,
  Video,
  Folder,
  MessageSquare,
} from "lucide-react";

const activities = [
  {
    icon: Zap,
    title: "Meeting summary generated",
    desc: "Q4 Roadmap",
    time: "10 min ago",
    color: "bg-green-50 text-green-600",
  },
  {
    icon: ClipboardCheck,
    title: "Task assigned to you",
    desc: "Update landing page",
    time: "1 hr ago",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: Video,
    title: "New meeting scheduled",
    desc: "Design Review Sprint 12",
    time: "2 hr ago",
    color: "bg-orange-50 text-orange-500",
  },
  {
    icon: Folder,
    title: "Project deadline updated",
    desc: "Mobile App v2",
    time: "3 hr ago",
    color: "bg-purple-50 text-purple-500",
  },
  {
  icon: MessageSquare,
  title: "Comment on task",
  desc: "API Integration",
  time: "5 hr ago",
  color: "bg-gray-100 text-gray-600",
},
];

export default function Activity() {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">

      <h2 className="mb-5 text-xl font-semibold text-[#111827]">
        Activity
      </h2>

      <div className="relative space-y-5 pl-1">

        <div className="absolute bottom-2 left-[15px] top-2 w-px bg-[#E5E7EB]" />

        {activities.map((item) => {

          const Icon = item.icon;

          return (

            <div
              key={item.title}
              className="relative flex gap-3"
            >

              <div
                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.color}`}
              >
                <Icon size={15} />
              </div>

              <div className="min-w-0 pt-0.5">

                <h3 className="text-sm font-medium text-[#111827]">
                  {item.title}
                </h3>

                <p className="text-sm text-gray-500">
                  {item.desc}
                </p>

                <p className="mt-0.5 text-xs text-gray-400">
                  {item.time}
                </p>

              </div>

            </div>

          );
        })}

      </div>

    </div>
  );
}
