"use client";

import { useEffect, useState } from "react";
import { Video } from "lucide-react";

import DueDateField from "@/app/components/task/DueDateField";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { isoDateOnly } from "@/app/lib/ids";
import type { ProjectMember, ProjectStatus } from "@/app/types";
import { mapProjectStatusToUi, PROJECT_STATUS_UI } from "@/lib/project-status";

type ProjectHeroProps = {
  project: {
    id: number;
    title: string;
    description: string;
    status: string;
    progress: number;
    tasks: number;
    dueDate: string;
    members?: ProjectMember[];
  };
  saving?: boolean;
  onSave?: (patch: { status: ProjectStatus; dueDate: string }) => Promise<void>;
  onStartMeeting?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

function dueSnapshot(dueDate: string) {
  return isoDateOnly(dueDate);
}

export default function ProjectHero({
  project,
  saving = false,
  onSave,
  onStartMeeting,
}: ProjectHeroProps) {
  const savedStatus = mapProjectStatusToUi(project.status);
  const savedDueDate = dueSnapshot(project.dueDate);
  const [status, setStatus] = useState<ProjectStatus>(savedStatus);
  const [dueDate, setDueDate] = useState(savedDueDate);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setStatus(mapProjectStatusToUi(project.status));
    setDueDate(dueSnapshot(project.dueDate));
    setEditing(false);
  }, [project.id]);

  useEffect(() => {
    if (editing) return;
    setStatus(savedStatus);
    setDueDate(savedDueDate);
  }, [editing, savedDueDate, savedStatus]);

  const dirty = status !== savedStatus || dueDate !== savedDueDate;
  const members = project.members ?? [];

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-4 sm:p-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:justify-between">
        <div className="flex min-w-0 gap-4 sm:gap-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xl font-bold text-white sm:h-14 sm:w-14 sm:text-2xl">
            {project.title.charAt(0)}
          </div>

          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl lg:text-4xl">
              {project.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as ProjectStatus);
                  setEditing(true);
                }}
                className="h-10 rounded-full border border-gray-200 bg-white px-4 text-sm font-medium text-gray-800 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                {PROJECT_STATUS_UI.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>

              <div className="w-52">
                <DueDateField
                  value={dueDate}
                  onChange={(value) => {
                    setDueDate(value);
                    setEditing(true);
                  }}
                />
              </div>
            </div>

            <div className="mt-3 flex max-w-xs items-center gap-3">
              <button
                type="button"
                disabled={saving || !dirty}
                onClick={() => {
                  setStatus(savedStatus);
                  setDueDate(savedDueDate);
                  setEditing(false);
                }}
                className="flex-1 rounded-full border border-slate-200 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || !onSave || !dirty}
                onClick={() => {
                  void (async () => {
                    try {
                      await onSave?.({ status, dueDate });
                      setEditing(false);
                    } catch {
                      setEditing(true);
                    }
                  })();
                }}
                className="flex-1 rounded-full bg-blue-600 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:opacity-100"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>

            <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-500">
              {project.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:items-start sm:gap-5">
          {members.length > 0 ? (
            <div className="flex -space-x-3">
              {members.slice(0, 5).map((member, index) => (
                <UserAvatar
                  key={`${member.userId ?? member.email ?? member.initials}-${index}`}
                  src={member.profileImage}
                  userId={member.userId}
                  email={member.email}
                  name={member.name}
                  initials={member.initials}
                  className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-white text-sm font-semibold text-white"
                />
              ))}
              {members.length > 5 ? (
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-xs font-semibold text-slate-600">
                  +{members.length - 5}
                </div>
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            onClick={onStartMeeting}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 sm:w-auto sm:py-4"
          >
            <Video size={18} />
            Start Meeting
          </button>
        </div>
      </div>
    </div>
  );
}
