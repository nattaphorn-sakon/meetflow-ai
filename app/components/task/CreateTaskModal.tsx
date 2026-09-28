"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";

import AssigneeSelect from "@/app/components/task/AssigneeSelect";
import DueDateField from "@/app/components/task/DueDateField";
import PrioritySelect from "@/app/components/task/PrioritySelect";
import StatusSelect from "@/app/components/task/StatusSelect";
import type { DirectoryMember, TaskStatus } from "@/app/types";
import { toUserId } from "@/lib/user-id";
import type { TaskPriorityUi } from "@/lib/task-status";

export type CreateTaskFormValue = {
  title: string;
  description: string;
  priority: TaskPriorityUi;
  dueDate: string;
  assignee: DirectoryMember;
  status: TaskStatus;
  projectId?: number;
};

function ProjectSelect({
  projects,
  value,
  onChange,
}: {
  projects: { id: number; title: string }[];
  value: number | null;
  onChange: (id: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = projects.find((project) => project.id === value);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-11 w-full items-center justify-between rounded-full border border-slate-200 bg-white px-4 text-left text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selected ? "font-medium text-slate-800" : "text-slate-400"
          }`}
        >
          {selected ? selected.title : "Select a project"}
        </span>
        <ChevronDown size={14} className="shrink-0 text-slate-400" />
      </button>
      {open ? (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1 shadow-lg">
          {projects.map((project) => {
            const active = project.id === value;
            return (
              <button
                key={project.id}
                type="button"
                onClick={() => {
                  onChange(project.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-800 transition ${
                  active ? "bg-blue-50" : "hover:bg-slate-50"
                }`}
              >
                <span className="truncate">{project.title}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

type CreateTaskModalProps = {
  isOpen: boolean;
  onClose: () => void;
  members: DirectoryMember[];
  onCreateTask: (
    task: CreateTaskFormValue
  ) => void | boolean | Promise<void | boolean>;
  defaults?: {
    title?: string;
    description?: string;
    assigneeUserId?: number | null;
    dueDate?: string;
    status?: TaskStatus;
    priority?: TaskPriorityUi;
  };
  projectLabel?: string;
  projects?: { id: number; title: string }[];
  projectId?: number | null;
  onProjectIdChange?: (id: number | null) => void;
  showDescription?: boolean;
  showStatus?: boolean;
};

export default function CreateTaskModal({
  isOpen,
  onClose,
  members,
  onCreateTask,
  defaults,
  projectLabel,
  projects,
  projectId = null,
  onProjectIdChange,
  showDescription = false,
  showStatus = false,
}: CreateTaskModalProps) {
  const [taskName, setTaskName] = useState(defaults?.title ?? "");
  const [description, setDescription] = useState(defaults?.description ?? "");
  const [assigneeUserId, setAssigneeUserId] = useState<number | null>(
    defaults?.assigneeUserId ?? null
  );
  const [priority, setPriority] = useState<TaskPriorityUi>(
    defaults?.priority ?? "Medium"
  );
  const [dueDate, setDueDate] = useState(defaults?.dueDate ?? "");
  const [status, setStatus] = useState<TaskStatus>(defaults?.status ?? "To Do");
  const [saving, setSaving] = useState(false);

  const fieldClass =
    "h-11 w-full rounded-full border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500";
  const labelClass = "text-[13px] font-semibold text-slate-700";

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!taskName.trim() || saving) return;
    if (projects?.length && (!projectId || projectId <= 0)) return;
    const assignee = members.find(
      (member) => toUserId(member.userId) === assigneeUserId
    );
    if (!assignee?.userId) return;
    const form = new FormData(e.currentTarget);
    const submittedDate = String(form.get("due_date") || dueDate).trim();

    setSaving(true);
    try {
      const result = await onCreateTask({
        title: taskName,
        description: description.trim(),
        priority,
        dueDate: submittedDate,
        assignee,
        status,
        projectId: projectId ?? undefined,
      });
      if (result === false) return;
      setTaskName("");
      setDescription("");
      setAssigneeUserId(null);
      setPriority("Medium");
      setDueDate("");
      setStatus("To Do");
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl transition-all">
        <div className="flex items-center justify-between pb-4">
          <h2 className="text-xl font-bold text-slate-900">Create Task</h2>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5 pt-2">
          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Task name</label>
            <input
              type="text"
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="e.g. Implement user auth"
              required
              className={fieldClass}
            />
          </div>

          {showDescription ? (
            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>
          ) : null}

          {projects && projects.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>Project</label>
              <ProjectSelect
                projects={projects}
                value={projectId}
                onChange={(id) => {
                  setAssigneeUserId(null);
                  onProjectIdChange?.(id);
                }}
              />
            </div>
          ) : projectLabel ? (
            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>Project</label>
              <input
                type="text"
                value={projectLabel}
                readOnly
                className={`${fieldClass} bg-slate-50 text-slate-600`}
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label className={labelClass}>Assignee</label>
            <AssigneeSelect
              members={members}
              value={assigneeUserId}
              onChange={setAssigneeUserId}
              size="md"
            />
          </div>

          {showStatus ? (
            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>Status</label>
              <StatusSelect value={status} onChange={setStatus} />
            </div>
          ) : null}

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>Priority</label>
              <PrioritySelect value={priority} onChange={setPriority} />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>Due date</label>
              <DueDateField value={dueDate} onChange={setDueDate} />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full border border-slate-200 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                !assigneeUserId ||
                saving ||
                Boolean(projects?.length && (!projectId || projectId <= 0))
              }
              className="flex-1 rounded-full bg-blue-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
