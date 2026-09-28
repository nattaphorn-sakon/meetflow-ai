"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Paperclip,
  Activity as ActivityIcon,
} from "lucide-react";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import { getAvatarColor, initialsFromName } from "@/app/lib/avatar";
import { api, type TaskCommentDto } from "@/app/lib/api";
import { formatRelativeTime } from "@/app/lib/time";
import AssigneeSelect from "@/app/components/task/AssigneeSelect";
import CommentBody from "@/app/components/task/CommentBody";
import CommentComposer from "@/app/components/task/CommentComposer";
import DueDateField from "@/app/components/task/DueDateField";
import PrioritySelect from "@/app/components/task/PrioritySelect";
import StatusSelect from "@/app/components/task/StatusSelect";
import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileLink from "@/app/components/ui/ProfileLink";
import { encodeMentionsInText } from "@/lib/comment-mentions";
import {
  assigneeCandidates,
  withCurrentAssignee,
} from "@/app/lib/assignee-options";
import type { TaskComment, TaskPriority, TaskStatus } from "@/app/types";

type DetailsDraft = {
  status: TaskStatus;
  priority: TaskPriority;
  assigneeUserId: number | null;
  dueDate: string;
};

function detailsSnapshot(task: {
  status: TaskStatus;
  priority: TaskPriority;
  assigneeUserId?: number | null;
  dueDate?: string;
}): DetailsDraft {
  return {
    status: task.status,
    priority: task.priority,
    assigneeUserId: task.assigneeUserId ?? null,
    dueDate: task.dueDate ?? "",
  };
}

function mapComment(row: TaskCommentDto): TaskComment {
  const name = row.author_name || "Unknown";
  return {
    id: String(row.comment_id),
    author: name,
    authorInitials: initialsFromName(name),
    authorColor: getAvatarColor(row.user_id, name),
    authorUserId: row.user_id,
    authorImage: row.author_image,
    text: row.body,
    time: row.created_at ? formatRelativeTime(row.created_at) : "just now",
  };
}

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { tasks, updateTask, profile, directory, projects, ready, workspaceDataLoading, activeWorkspace } =
    useApp();
  const { user } = useAuth();
  const { showToast } = useToast();
  const task = tasks.find((item) => item.id === Number(params.id));
  const waitingForTasks = !ready || workspaceDataLoading;
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [savingComment, setSavingComment] = useState(false);
  const [draft, setDraft] = useState<DetailsDraft | null>(null);
  const [savingDetails, setSavingDetails] = useState(false);

  const assigneeMembers = useMemo(() => {
    if (!task) return [];
    const project = projects.find((item) => item.id === task.projectId);
    return withCurrentAssignee(assigneeCandidates(directory, project), {
      userId: task.assigneeUserId,
      name: task.assignee,
      initials: task.assigneeInitials,
      color: task.assigneeColor,
      profileImage: task.assigneeProfileImage,
    });
  }, [directory, projects, task]);

  useEffect(() => {
    if (!task?.id) {
      setComments([]);
      return;
    }
    let cancelled = false;
    setCommentsLoading(true);
    void api.taskComments(task.id).then((result) => {
      if (cancelled) return;
      setCommentsLoading(false);
      if (!result.ok || !result.data) {
        setComments([]);
        return;
      }
      setComments(result.data.map(mapComment));
    });
    return () => {
      cancelled = true;
    };
  }, [task?.id]);

  useEffect(() => {
    if (!task) {
      setDraft(null);
      return;
    }
    setDraft(detailsSnapshot(task));
  }, [task?.id]);

  async function submitComment() {
    if (!task || !commentText.trim() || savingComment) return;
    setSavingComment(true);
    const body = encodeMentionsInText(commentText.trim(), assigneeMembers);
    const result = await api.addTaskComment(task.id, body);
    setSavingComment(false);
    if (!result.ok || !result.data) {
      showToast(result.message || "Unable to add comment.", "error");
      return;
    }
    setComments((current) => [...current, mapComment(result.data!)]);
    setCommentText("");
    showToast("Comment added");
  }

  if (!task) {
    if (waitingForTasks) {
      return (
        <div className="min-w-0 p-1">
          <p className="text-base text-slate-600">Loading task...</p>
        </div>
      );
    }
    return (
      <div className="min-w-0 p-1">
        <p className="text-base text-slate-600">Task not found.</p>
        <button
          type="button"
          className="mt-4 min-h-10 text-base text-blue-600"
          onClick={() => router.push("/tasks")}
        >
          Back to Tasks
        </button>
      </div>
    );
  }

  const labelClass =
    "text-[13px] font-semibold uppercase tracking-wider text-slate-500";
  const resolvedTask = task;
  const canEdit = Boolean(
    user?.userId &&
      (activeWorkspace?.owner?.toLowerCase() === "owner" ||
        user.userId === resolvedTask.assigneeUserId)
  );
  const view = draft ?? detailsSnapshot(resolvedTask);
  const dirty =
    view.status !== resolvedTask.status ||
    view.priority !== resolvedTask.priority ||
    view.assigneeUserId !== (resolvedTask.assigneeUserId ?? null) ||
    (view.dueDate || "") !== (resolvedTask.dueDate || "");

  function patchDraft(patch: Partial<DetailsDraft>) {
    setDraft((current) => ({
      ...(current ?? detailsSnapshot(resolvedTask)),
      ...patch,
    }));
  }

  async function saveDetails() {
    if (!dirty || !canEdit) return;
    setSavingDetails(true);
    try {
      await updateTask(resolvedTask.id, {
        status: view.status,
        priority: view.priority,
        assigneeUserId: view.assigneeUserId,
        dueDate: view.dueDate,
      });
      showToast("Task updated");
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Unable to update task.",
        "error"
      );
    } finally {
      setSavingDetails(false);
    }
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="flex flex-col gap-6 lg:col-span-2">
              <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-sm text-blue-600">
                    {task.project}
                  </span>
                  <span>/</span>
                  <span>TASK-{task.id}</span>
                  {task.createdFromMeeting && (
                    <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-sm text-indigo-600">
                      Created from Meeting
                    </span>
                  )}
                </div>
                <h1 className="text-xl font-medium leading-snug text-slate-600">
                  {task.title}
                </h1>
                <div className="space-y-3 pt-1 text-base leading-relaxed text-slate-500">
                  <p>{task.description || "No description yet."}</p>
                </div>
              </div>

              <div className="flex flex-col gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-600">
                  Comments{" "}
                  <span className="font-normal text-slate-400">
                    ({comments.length})
                  </span>
                </h2>
                <div className="flex flex-col gap-4">
                  {commentsLoading && (
                    <p className="text-sm text-slate-400">Loading comments...</p>
                  )}
                  {!commentsLoading && comments.length === 0 && (
                    <p className="text-sm text-slate-400">No comments yet.</p>
                  )}
                  {comments.map((comment) => (
                    <div key={comment.id} className="flex gap-3">
                      <UserAvatar
                        userId={comment.authorUserId}
                        src={comment.authorImage}
                        name={comment.author}
                        initials={comment.authorInitials}
                        className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold text-white"
                      />
                      <div className="flex flex-1 flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <ProfileLink
                            userId={comment.authorUserId}
                            className="text-sm font-semibold text-slate-600 hover:underline"
                          >
                            {comment.author}
                          </ProfileLink>
                          <span className="text-sm text-slate-400">
                            {comment.time}
                          </span>
                        </div>
                        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                          <CommentBody
                            text={comment.text}
                            members={assigneeMembers}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <UserAvatar
                    profileLink={false}
                    userId={user?.userId}
                    name={`${profile.firstName} ${profile.lastName}`}
                    email={profile.email}
                    src={profile.profileImage}
                    initials={`${profile.firstName[0] ?? ""}${profile.lastName[0] ?? ""}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
                  />
                  <CommentComposer
                    members={assigneeMembers}
                    value={commentText}
                    disabled={savingComment}
                    onChange={setCommentText}
                    onSubmit={() => void submitComment()}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 text-base font-semibold text-slate-600">
                  <ActivityIcon size={18} className="text-slate-400" />
                  <span>Activity</span>
                </div>
                <div className="flex flex-col gap-3 pl-1 text-sm text-slate-500">
                  {task.createdFromMeeting && (
                    <div>Task created from {task.createdFromMeeting}</div>
                  )}
                  <div>Assigned to {task.assignee}</div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Status</label>
                  <StatusSelect
                    value={view.status}
                    disabled={!canEdit}
                    onChange={(status) => patchDraft({ status })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Priority</label>
                  <PrioritySelect
                    value={view.priority}
                    disabled={!canEdit}
                    onChange={(priority) => patchDraft({ priority })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Assignee</label>
                  <AssigneeSelect
                    members={assigneeMembers}
                    value={view.assigneeUserId}
                    size="md"
                    disabled={!canEdit}
                    onChange={(userId) => patchDraft({ assigneeUserId: userId })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Due Date</label>
                  <DueDateField
                    value={view.dueDate}
                    disabled={!canEdit}
                    onChange={(dueDate) => patchDraft({ dueDate })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className={labelClass}>Project</label>
                  <div className="flex h-11 items-center gap-2 rounded-full border border-blue-100 bg-blue-50/60 px-4 text-sm font-medium text-blue-600">
                    <span className="h-2 w-2 rounded bg-blue-600" />
                    <span>{task.project}</span>
                  </div>
                </div>
                {canEdit ? (
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setDraft(detailsSnapshot(task))}
                    disabled={savingDetails || !dirty}
                    className="flex-1 rounded-full border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveDetails()}
                    disabled={savingDetails || !dirty}
                    className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:opacity-100"
                  >
                    {savingDetails ? "Saving..." : "Save"}
                  </button>
                </div>
                ) : null}
              </div>

              <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                    <Paperclip size={16} className="text-slate-400" />
                    <span>Attachments</span>
                  </div>
                  <span className="text-sm text-slate-400">0 files</span>
                </div>
              </div>
            </div>
          </div>
    </div>
  );
}
