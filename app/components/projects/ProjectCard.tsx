"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, Trash2 } from "lucide-react";
import Link from "next/link";

import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { formatProjectDue, projectStatusStyle } from "@/app/lib/project-display";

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
  const { deleteProject, activeWorkspace } = useApp();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const canDelete = activeWorkspace?.owner?.toLowerCase() === "owner";
  const statusStyle = projectStatusStyle(status);

  return (
    <div className="group relative transition-all duration-300 hover:-translate-y-1">
    <Link href={`/projects/${id}`} className="block">
      <div className="flex h-[320px] flex-col rounded-3xl border border-gray-200 bg-white p-6 shadow-s transition-shadow duration-300 group-hover:shadow-sm">
        {/* Top */}
        <div>
          {/* Header */}
          <div className="flex min-h-8 items-center justify-between gap-3">
            <span
              className={`rounded-full px-4 py-1 text-sm font-medium ${statusStyle.badge}`}
            >
              {status}
            </span>
            {canDelete ? <span className="h-8 w-8 shrink-0" aria-hidden /> : null}
          </div>

          {/* Title */}
          <h3 className="mt-6 min-h-7 line-clamp-1 text-lg font-semibold text-[#111827]">
            {title}
          </h3>

          {/* Description */}
          <p className="mt-3 min-h-14 line-clamp-2 text-base leading-7 text-gray-500">
            {description}
          </p>
        </div>

        {/* Bottom */}
        <div className="mt-auto">
          {/* Progress */}
          <div>
            <div className="mt-2 mb-1 flex justify-between">
              <span className="text-gray-500">{tasks} tasks</span>

              <span className={statusStyle.text}>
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
          <div className="mt-6 flex min-h-9 items-center justify-between">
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
              <span>{formatProjectDue(dueDate)}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
      {canDelete ? (
      <button
        type="button"
        aria-label={`Delete ${title}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setConfirmOpen(true);
        }}
        className="absolute right-5 top-[1.65rem] flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={16} />
      </button>
      ) : null}
      {canDelete && confirmOpen
        ? createPortal(
            <ConfirmDialog
              isOpen={confirmOpen}
              onClose={() => setConfirmOpen(false)}
              onConfirm={() => {
                void deleteProject(id);
                showToast("Project deleted");
              }}
              title="Delete project?"
              message="This action cannot be undone."
            />,
            document.body
          )
        : null}
    </div>
  );
}
