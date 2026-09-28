"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Calendar, Flag, Trash2 } from "lucide-react";

import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileLink from "@/app/components/ui/ProfileLink";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";

type TaskCardProps = {
  id?: string | number;
  tag: string;
  tagColor: string;
  title: string;
  priority: "High" | "Medium" | "Low";
  date: string;
  assigneeInitials: string;
  assigneeColor: string;
  assigneeUserId?: number | null;
  assigneeName?: string;
  assigneeProfileImage?: string | null;
};

export default function TaskCard({
  id = "1",
  tag,
  tagColor,
  title,
  priority,
  date,
  assigneeInitials,
  assigneeColor: _assigneeColor,
  assigneeUserId,
  assigneeName,
  assigneeProfileImage,
}: TaskCardProps) {
  const { deleteTask, activeWorkspace } = useApp();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isWorkspaceOwner = activeWorkspace?.owner?.toLowerCase() === "owner";
  const canDelete = Boolean(
    user?.userId &&
      (isWorkspaceOwner ||
        (assigneeUserId && user.userId === assigneeUserId))
  );

  const flagColor =
    priority === "High"
      ? "text-red-500"
      : priority === "Medium"
      ? "text-amber-500"
      : "text-emerald-500";

  return (
    <div className="group relative">
    <Link href={`/tasks/${id}`} className="block">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md cursor-pointer">
        <div className="flex items-start justify-between gap-3">
          <span
            className={`inline-block rounded-md px-2.5 py-1 text-sm font-medium ${tagColor}`}
          >
            {tag}
          </span>
          {canDelete ? <span className="h-8 w-8 shrink-0" aria-hidden /> : null}
        </div>

        <h3 className="text-lg font-medium leading-snug text-slate-600">
          {title}
        </h3>

        <div className="flex items-center justify-between gap-3 pt-0.5 text-sm text-slate-500">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center gap-1.5 font-medium capitalize">
              <Flag size={16} className={flagColor} />
              <span className={flagColor}>{priority}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar size={16} />
              <span>{date}</span>
            </div>
          </div>

          <ProfileLink
            userId={assigneeUserId}
            className="flex min-w-0 items-center gap-2"
          >
            <UserAvatar
              profileLink={false}
              userId={assigneeUserId}
              src={assigneeProfileImage}
              name={assigneeName}
              email={assigneeName}
              initials={assigneeInitials}
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
            />
            {assigneeName ? (
              <span className="hidden max-w-[140px] truncate text-base font-medium text-slate-500 hover:underline sm:inline">
                {assigneeName}
              </span>
            ) : null}
          </ProfileLink>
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
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 size={16} />
        </button>
      ) : null}
      {confirmOpen
        ? createPortal(
            <ConfirmDialog
              isOpen={confirmOpen}
              onClose={() => setConfirmOpen(false)}
              onConfirm={() => {
                void (async () => {
                  try {
                    await deleteTask(Number(id));
                    showToast("Task deleted");
                  } catch (error) {
                    showToast(
                      error instanceof Error
                        ? error.message
                        : "Unable to delete task.",
                      "error"
                    );
                  }
                })();
              }}
              title="Delete task?"
              message="This action cannot be undone."
            />,
            document.body
          )
        : null}
    </div>
  );
}
