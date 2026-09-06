import { asNumber, asString } from "@/lib/schema";
import { NOTIFICATION_TYPES } from "@/lib/notification-types";
import {
  getNotificationForUser,
  type NotificationRecord,
} from "@/services/notification.service";
import { canAccessProject, getProjectRow } from "@/services/project.service";
import { getMeetingRow, isMeetingParticipantOrOrganizer } from "@/services/meeting.service";
import { getTaskForUser } from "@/services/task.service";
import { isWorkspaceMember, getWorkspaceById } from "@/services/workspace.service";

export type NotificationDetail = NotificationRecord & {
  actor: {
    user_id: number;
    full_name: string;
    profile_image: string | null;
  } | null;
  workspace: { workspace_id: number; name: string; accessible: boolean } | null;
  project: { project_id: number; name: string; accessible: boolean } | null;
  meeting: { meeting_id: number; name: string; accessible: boolean } | null;
  task: { task_id: number; name: string; accessible: boolean } | null;
  unavailable: string | null;
};

export async function getNotificationDetail(
  notificationId: number,
  userId: number
): Promise<NotificationDetail> {
  const record = await getNotificationForUser(notificationId, userId);
  if (!record) {
    const { HttpError } = await import("@/lib/http");
    throw new HttpError(404, "Notification not found");
  }

  if (record.type === NOTIFICATION_TYPES.workspaceMemberRemoved) {
    return {
      ...record,
      actor_user_id: null,
      actor_name: null,
      actor_image: null,
      actor: null,
      workspace: record.workspace_id
        ? {
            workspace_id: record.workspace_id,
            name: record.workspace_name || "Workspace",
            accessible: false,
          }
        : null,
      project: null,
      meeting: null,
      task: null,
      unavailable: null,
    };
  }

  let unavailable: string | null = null;

  let workspace: NotificationDetail["workspace"] = record.workspace_id
    ? {
        workspace_id: record.workspace_id,
        name: record.workspace_name || "Workspace",
        accessible: false,
      }
    : null;
  if (record.workspace_id) {
    try {
      const live = await getWorkspaceById(record.workspace_id);
      const accessible = await isWorkspaceMember(record.workspace_id, userId);
      workspace = {
        workspace_id: live.workspace_id,
        name: live.name,
        accessible,
      };
    } catch {
      unavailable = "This item is no longer available.";
    }
  }

  let project: NotificationDetail["project"] = record.project_id
    ? {
        project_id: record.project_id,
        name: record.project_name || "Project",
        accessible: false,
      }
    : null;
  if (record.project_id) {
    try {
      const row = await getProjectRow(record.project_id);
      const accessible = await canAccessProject(record.project_id, userId);
      project = {
        project_id: record.project_id,
        name: asString(row.title),
        accessible,
      };
      if (!accessible) {
        unavailable = "This item is no longer available.";
      }
    } catch {
      unavailable = "This item is no longer available.";
      if (project) project.accessible = false;
    }
  }

  let meeting: NotificationDetail["meeting"] = record.meeting_id
    ? {
        meeting_id: record.meeting_id,
        name: record.meeting_title || "Meeting",
        accessible: false,
      }
    : null;
  if (record.meeting_id) {
    try {
      const row = await getMeetingRow(record.meeting_id);
      const accessible = await isMeetingParticipantOrOrganizer(
        record.meeting_id,
        userId
      );
      const titleCol = row.title ?? row.meeting_title ?? row.name;
      meeting = {
        meeting_id: record.meeting_id,
        name: asString(titleCol),
        accessible,
      };
      if (!accessible) {
        unavailable = "This item is no longer available.";
      }
    } catch {
      unavailable = "This item is no longer available.";
      if (meeting) meeting.accessible = false;
    }
  }

  let task: NotificationDetail["task"] = record.task_id
    ? {
        task_id: record.task_id,
        name: record.task_title || "Task",
        accessible: false,
      }
    : null;
  if (record.task_id) {
    try {
      const live = await getTaskForUser(record.task_id, userId);
      task = {
        task_id: live.task_id,
        name: live.title,
        accessible: true,
      };
    } catch {
      unavailable = "This item is no longer available.";
      if (task) task.accessible = false;
    }
  }

  if (
    record.type === NOTIFICATION_TYPES.workspaceInvitation &&
    (record.invitation_status === "pending" || !record.invitation_status)
  ) {
    unavailable = null;
  }

  return {
    ...record,
    actor: record.actor_user_id
      ? {
          user_id: record.actor_user_id,
          full_name: record.actor_name || "Someone",
          profile_image: record.actor_image,
        }
      : null,
    workspace,
    project,
    meeting,
    task,
    unavailable,
  };
}

export { asNumber };
