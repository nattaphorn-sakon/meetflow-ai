"use client";

import { Calendar } from "lucide-react";
import Link from "next/link";
import UserAvatar from "@/app/components/ui/UserAvatar";

type ProjectCardProps = {
  id: number;
  title: string;
  description: string;
  status: string;
  progress: number;
  tasks: number;
  dueDate: string;
  members?: {
    initials: string;
    color: string;
    name?: string;
    email?: string;
    userId?: number;
    profileImage?: string | null;
  }[];
};

export default function ProjectCard({
  id,
  title,
  description,
  status,
  progress,
  tasks,
  dueDate,
  members,
}: ProjectCardProps) {
  const statusStyle =
    {
      "In Progress": {
        badge: "bg-blue-100 text-blue-600",
        progress: "bg-blue-600",
        dot: "bg-blue-600",
        circle: "bg-blue-100",
      },

      Planning: {
        badge: "bg-amber-100 text-amber-600",
        progress: "bg-amber-500",
        dot: "bg-amber-500",
        circle: "bg-amber-100",
      },

      "At Risk": {
        badge: "bg-red-100 text-red-600",
        progress: "bg-red-500",
        dot: "bg-red-500",
        circle: "bg-red-100",
      },

      Completed: {
        badge: "bg-green-100 text-green-600",
        progress: "bg-green-500",
        dot: "bg-green-500",
        circle: "bg-green-100",
      },
    }[status] ?? {
      badge: "bg-gray-100 text-gray-600",
      progress: "bg-gray-500",
      dot: "bg-gray-500",
      circle: "bg-gray-100",
    };

  return (
    <Link href={`/projects/${id}`} className="block">
      <div className="flex h-[320px] flex-col rounded-3xl border border-gray-200 bg-white p-6 shadow-s transition-all duration-300 hover:-translate-y-1 hover:shadow-sm">
        {/* Top */}
        <div>
          {/* Header */}
          <div className="flex items-start justify-between">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full ${statusStyle.circle}`}
            >
              <div className={`h-5 w-5 rounded-full ${statusStyle.dot}`} />
            </div>

            <span
              className={`rounded-full px-4 py-1 text-sm font-medium ${statusStyle.badge}`}
            >
              {status}
            </span>
          </div>

          {/* Title */}
          <h3 className="mt-6 text-lg font-semibold text-[#111827]">
            {title}
          </h3>

          {/* Description */}
          <p className="mt-3 line-clamp-2 text-base leading-7 text-gray-500">
            {description}
          </p>
        </div>

        {/* Bottom */}
        <div>
          {/* Progress */}
          <div>
            <div className="mt-2 mb-1 flex justify-between">
              <span className="text-gray-500">{tasks} tasks</span>

              <span className={statusStyle.badge.split(" ")[1]}>
                {progress}%
              </span>
            </div>

            <div className="h-2 rounded-full bg-gray-200">
              <div
                className={`h-2 rounded-full ${statusStyle.progress}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 flex items-center justify-between">
            <div className="flex -space-x-2">
              {(members ?? []).slice(0, 3).map((member, index) => (
                <UserAvatar
                  key={`${member.userId ?? member.email ?? member.initials}-${index}`}
                  src={member.profileImage}
                  userId={member.userId}
                  email={member.email}
                  name={member.name}
                  initials={member.initials}
                  className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-white text-sm font-semibold text-white"
                />
              ))}
            </div>

            <div className="flex items-center gap-2 text-gray-400">
              <Calendar size={16} />
              <span>{dueDate}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}