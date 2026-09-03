import { NOTIFICATION_TYPES } from "@/lib/notification-types";

const TERMINAL = new Set(["accepted", "declined", "cancelled", "expired"]);

export function notificationEventType(item: {
  eventType?: string | null;
  type?: string | null;
}): string {
  return String(item.eventType || item.type || "");
}

export function meetingIdFromNotification(item: {
  meetingId?: number | string | null;
  meeting_id?: number | string | null;
  meeting?: { meeting_id?: number | string | null } | null;
  link?: string | null;
}): number | null {
  const direct =
    num(item.meetingId) ??
    num(item.meeting_id) ??
    num(item.meeting?.meeting_id ?? null);
  if (direct) return direct;
  const match = String(item.link || "").match(/\/meetings\/(\d+)/);
  return match ? num(match[1]) : null;
}

export function isMeetingInvitationNotification(item: {
  eventType?: string | null;
  type?: string | null;
}): boolean {
  return notificationEventType(item) === NOTIFICATION_TYPES.meetingInvitation;
}

export function isWorkspaceInvitationNotification(item: {
  eventType?: string | null;
  type?: string | null;
  invitationId?: number | null;
  invitation_id?: number | null;
}): boolean {
  const event = notificationEventType(item);
  const invitationId = item.invitationId ?? item.invitation_id ?? null;
  return (
    event === NOTIFICATION_TYPES.workspaceInvitation ||
    (typeof invitationId === "number" &&
      invitationId > 0 &&
      event !== NOTIFICATION_TYPES.workspaceInvitationAccepted &&
      event !== NOTIFICATION_TYPES.workspaceInvitationDeclined &&
      event !== NOTIFICATION_TYPES.meetingInvitation)
  );
}

export function workspaceInvitationStatus(item: {
  invitationStatus?: string | null;
  invitation_status?: string | null;
  invitation?: { status?: string | null } | null;
}): string {
  const raw =
    item.invitation?.status ||
    item.invitationStatus ||
    item.invitation_status ||
    "";
  return String(raw).toLowerCase();
}

export function isPendingWorkspaceInvitation(item: {
  eventType?: string | null;
  type?: string | null;
  invitationId?: number | null;
  invitation_id?: number | null;
  invitationStatus?: string | null;
  invitation_status?: string | null;
  invitation?: { status?: string | null } | null;
}): boolean {
  if (!isWorkspaceInvitationNotification(item)) return false;
  const status = workspaceInvitationStatus(item);
  if (!status) return true;
  return !TERMINAL.has(status);
}

export function isTerminalInvitationStatus(status: string) {
  return TERMINAL.has(status);
}

type Accessible = { accessible?: boolean | null } | null | undefined;

export type NotificationClickIntent =
  | { kind: "invite-modal" }
  | { kind: "history-modal" }
  | { kind: "workspace"; workspaceId: number }
  | { kind: "project"; workspaceId: number | null; projectId: number }
  | { kind: "meeting"; workspaceId: number | null; meetingId: number }
  | { kind: "task"; workspaceId: number | null; taskId: number };

type ClickSource = {
  eventType?: string | null;
  type?: string | null;
  invitationId?: number | null;
  invitation_id?: number | null;
  invitationStatus?: string | null;
  invitation_status?: string | null;
  invitation?: { status?: string | null } | null;
  workspace_id?: number | null;
  workspaceId?: number | null;
  project_id?: number | null;
  projectId?: number | null;
  meeting_id?: number | null;
  meetingId?: number | null;
  task_id?: number | null;
  taskId?: number | null;
  workspace?: (Accessible & { workspace_id?: number | null }) | null;
  project?: Accessible;
  meeting?: (Accessible & { meeting_id?: number | null }) | null;
  task?: Accessible;
  unavailable?: string | null;
};

function num(value: number | string | null | undefined) {
  const id = typeof value === "number" ? value : Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function notificationClickIntent(item: ClickSource): NotificationClickIntent {
  const event = notificationEventType(item);
  const workspaceId =
    num(item.workspace?.workspace_id) ??
    num(item.workspace_id) ??
    num(item.workspaceId);
  const projectId = num(item.project_id) ?? num(item.projectId);
  const meetingId = meetingIdFromNotification(item);
  const taskId = num(item.task_id) ?? num(item.taskId);
  const projectOk = Boolean(item.project?.accessible);
  const meetingOk = Boolean(item.meeting?.accessible);
  const taskOk = Boolean(item.task?.accessible);

  if (isPendingWorkspaceInvitation(item)) {
    return { kind: "invite-modal" };
  }

  if (isWorkspaceInvitationNotification(item)) {
    const status = workspaceInvitationStatus(item);
    if (status === "accepted" && workspaceId && item.workspace?.accessible) {
      return { kind: "workspace", workspaceId };
    }
    return { kind: "history-modal" };
  }

  if (event === NOTIFICATION_TYPES.workspaceInvitationAccepted) {
    if (workspaceId && (item.workspace ? item.workspace.accessible : true)) {
      return { kind: "workspace", workspaceId };
    }
    return { kind: "history-modal" };
  }

  if (event === NOTIFICATION_TYPES.workspaceInvitationDeclined) {
    return { kind: "history-modal" };
  }

  if (
    event === NOTIFICATION_TYPES.projectMemberAdded ||
    event === NOTIFICATION_TYPES.projectMemberRemoved
  ) {
    if (projectId && projectOk) {
      return { kind: "project", workspaceId, projectId };
    }
    return { kind: "history-modal" };
  }

  if (
    event === NOTIFICATION_TYPES.meetingInvitation ||
    event === NOTIFICATION_TYPES.meetingCall ||
    event === NOTIFICATION_TYPES.meetingMissedCall ||
    event === "meeting"
  ) {
    if (meetingId) {
      return { kind: "meeting", workspaceId, meetingId };
    }
    return { kind: "history-modal" };
  }

  if (
    event === NOTIFICATION_TYPES.taskAssigned ||
    event === NOTIFICATION_TYPES.taskUpdated ||
    event === "task"
  ) {
    if (taskId && taskOk) {
      return { kind: "task", workspaceId, taskId };
    }
    return { kind: "history-modal" };
  }

  if (item.unavailable) return { kind: "history-modal" };
  if (projectId && projectOk) return { kind: "project", workspaceId, projectId };
  if (meetingId && meetingOk) return { kind: "meeting", workspaceId, meetingId };
  if (taskId && taskOk) return { kind: "task", workspaceId, taskId };
  if (workspaceId && (item.workspace ? item.workspace.accessible : true)) {
    return { kind: "workspace", workspaceId };
  }
  return { kind: "history-modal" };
}
