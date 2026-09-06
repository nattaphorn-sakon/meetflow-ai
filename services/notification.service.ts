import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getPool, type Queryable } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asNullableString,
  asString,
  ensureNotificationEventColumns,
  ensureWorkspaceInvitationsTable,
  ensureWorkspaceOwnershipTransfersTable,
  getColumns,
  insertRow,
  pickCol,
} from "@/lib/schema";
import {
  NOTIFICATION_TYPES,
  REALTIME_EVENTS,
  uiTypeForNotification,
} from "@/lib/notification-types";
import { emitToUser } from "@/lib/realtime-emit";

export type NotificationRecord = {
  notification_id: number;
  title: string;
  description: string;
  is_read: boolean;
  type: string;
  ui_type: ReturnType<typeof uiTypeForNotification>;
  link: string | null;
  created_at: string | null;
  actor_user_id: number | null;
  actor_name: string | null;
  actor_image: string | null;
  workspace_id: number | null;
  workspace_name: string | null;
  project_id: number | null;
  project_name: string | null;
  meeting_id: number | null;
  meeting_title: string | null;
  task_id: number | null;
  task_title: string | null;
  invitation_id: number | null;
  invitation_status: string | null;
  invitation_created_at: string | null;
  invitation_responded_at: string | null;
  invitation: {
    invitation_id: number;
    status: string;
    responded_at: string | null;
    created_at: string | null;
  } | null;
  ownership_transfer_id: number | null;
  ownership_transfer_status: string | null;
  ownership_transfer_created_at: string | null;
  ownership_transfer_responded_at: string | null;
  ownership_transfer: {
    ownership_transfer_id: number;
    status: string;
    responded_at: string | null;
    created_at: string | null;
  } | null;
};

function meetingIdFromLink(link: unknown): number | null {
  const match = String(link || "").match(/\/meetings\/(\d+)/);
  if (!match) return null;
  const id = asNumber(match[1]);
  return id > 0 ? id : null;
}

function eventTypeFromRow(row: RowDataPacket): string {
  return asString(
    row.event_type || row.notification_type || row.type,
    "bell"
  );
}

function mapRow(row: RowDataPacket): NotificationRecord {
  const idCol = row.notification_id ?? row.id;
  const desc = row.description ?? row.body ?? row.desc ?? row.message;
  const read = row.is_read ?? row.isRead ?? row.read;
  const type = eventTypeFromRow(row);
  const hideActor = type === NOTIFICATION_TYPES.workspaceMemberRemoved;
  return {
    notification_id: asNumber(idCol),
    title: asString(row.title),
    description: asString(desc),
    is_read: Boolean(Number(read)),
    type,
    ui_type: uiTypeForNotification(type),
    link: row.link ? asString(row.link) : null,
    created_at: row.created_at ? asString(row.created_at) : null,
    actor_user_id: hideActor
      ? null
      : row.actor_user_id
        ? asNumber(row.actor_user_id)
        : null,
    actor_name: hideActor
      ? null
      : row.actor_name
        ? asString(row.actor_name)
        : null,
    actor_image: hideActor ? null : asNullableString(row.actor_image),
    workspace_id: row.workspace_id ? asNumber(row.workspace_id) : null,
    workspace_name: row.workspace_name ? asString(row.workspace_name) : null,
    project_id: row.project_id ? asNumber(row.project_id) : null,
    project_name: row.project_name ? asString(row.project_name) : null,
    meeting_id: asNumber(row.meeting_id) || meetingIdFromLink(row.link),
    meeting_title: row.meeting_title ? asString(row.meeting_title) : null,
    task_id: row.task_id ? asNumber(row.task_id) : null,
    task_title: row.task_title ? asString(row.task_title) : null,
    invitation_id: row.invitation_id ? asNumber(row.invitation_id) : null,
    invitation_status: row.invitation_status
      ? asString(row.invitation_status)
      : row.invitation_id
        ? "pending"
        : null,
    invitation_created_at: row.invitation_created_at
      ? asString(row.invitation_created_at)
      : null,
    invitation_responded_at: row.invitation_responded_at
      ? asString(row.invitation_responded_at)
      : null,
    invitation: row.invitation_id
      ? {
          invitation_id: asNumber(row.invitation_id),
          status: row.invitation_status
            ? asString(row.invitation_status)
            : "pending",
          responded_at: row.invitation_responded_at
            ? asString(row.invitation_responded_at)
            : null,
          created_at: row.invitation_created_at
            ? asString(row.invitation_created_at)
            : null,
        }
      : null,
    ownership_transfer_id: row.ownership_transfer_id
      ? asNumber(row.ownership_transfer_id)
      : null,
    ownership_transfer_status: row.ownership_transfer_status
      ? asString(row.ownership_transfer_status)
      : row.ownership_transfer_id
        ? "pending"
        : null,
    ownership_transfer_created_at: row.ownership_transfer_created_at
      ? asString(row.ownership_transfer_created_at)
      : null,
    ownership_transfer_responded_at: row.ownership_transfer_responded_at
      ? asString(row.ownership_transfer_responded_at)
      : null,
    ownership_transfer: row.ownership_transfer_id
      ? {
          ownership_transfer_id: asNumber(row.ownership_transfer_id),
          status: row.ownership_transfer_status
            ? asString(row.ownership_transfer_status)
            : "pending",
          responded_at: row.ownership_transfer_responded_at
            ? asString(row.ownership_transfer_responded_at)
            : null,
          created_at: row.ownership_transfer_created_at
            ? asString(row.ownership_transfer_created_at)
            : null,
        }
      : null,
  };
}

async function recipientColumn() {
  return (
    (await pickCol("notifications", ["user_id", "receiver_id", "recipient_id"])) ??
    "user_id"
  );
}

async function columnTypeInfo(column: string) {
  const schema = process.env.DB_NAME || "meetflow_ai";
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT DATA_TYPE, COLUMN_TYPE, CHARACTER_MAXIMUM_LENGTH
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'notifications' AND COLUMN_NAME = ?`,
    [schema, column]
  );
  return rows[0] ?? null;
}

async function valueForTypeColumn(column: string, eventType: string): Promise<string> {
  const meta = await columnTypeInfo(column);
  if (!meta) return eventType;
  const dataType = asString(meta.DATA_TYPE).toLowerCase();
  const columnType = asString(meta.COLUMN_TYPE).toLowerCase();
  const ui = uiTypeForNotification(eventType);
  if (dataType === "enum") {
    const allowed = [...columnType.matchAll(/'([^']+)'/g)].map((match) => match[1]);
    if (allowed.includes(eventType)) return eventType;
    if (allowed.includes(ui)) return ui;
    if (eventType.includes("meeting") && allowed.includes("meeting")) return "meeting";
    return allowed[0] ?? eventType;
  }
  const maxLen = Number(meta.CHARACTER_MAXIMUM_LENGTH || 0);
  if (maxLen > 0 && eventType.length > maxLen) return ui;
  return eventType;
}

export async function listNotifications(userId: number) {
  await ensureNotificationEventColumns();
  await ensureWorkspaceInvitationsTable();
  await ensureWorkspaceOwnershipTransfersTable();
  const cols = await getColumns("notifications");
  const recipientCol = await recipientColumn();
  const workspaceName =
    (await pickCol("workspaces", ["workspace_name", "name", "title"])) ??
    "workspace_name";
  const projectTitle =
    (await pickCol("projects", ["title", "project_name", "name"])) ?? "title";
  const meetingTitle =
    (await pickCol("meetings", ["title", "meeting_title", "name"])) ?? "title";
  const taskTitle =
    (await pickCol("tasks", ["title", "task_name", "name"])) ?? "title";
  const hasActor = cols.has("actor_user_id");
  const hasWorkspace = cols.has("workspace_id");
  const hasProject = cols.has("project_id");
  const hasMeeting = cols.has("meeting_id");
  const hasTask = cols.has("task_id");
  const hasInvitation = cols.has("invitation_id");
  const hasOwnershipTransfer = cols.has("ownership_transfer_id");
  const joinProject = hasProject || hasTask;
  const joinWorkspace = hasWorkspace || joinProject;
  const projectKey = [hasProject ? "n.project_id" : null, hasTask ? "t.project_id" : null]
    .filter(Boolean)
    .join(", ");
  const workspaceKey = [
    hasWorkspace ? "n.workspace_id" : null,
    joinProject ? "p.workspace_id" : null,
  ]
    .filter(Boolean)
    .join(", ");

  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT n.*
            ${hasActor ? ", a.full_name AS actor_name, a.profile_image AS actor_image" : ""}
            ${joinWorkspace ? `, w.\`${workspaceName}\` AS workspace_name` : ""}
            ${joinProject ? `, p.\`${projectTitle}\` AS project_name` : ""}
            ${hasMeeting ? `, m.\`${meetingTitle}\` AS meeting_title` : ""}
            ${hasTask ? `, t.\`${taskTitle}\` AS task_title` : ""}
            ${hasInvitation ? ", wi.status AS invitation_status, wi.created_at AS invitation_created_at, wi.responded_at AS invitation_responded_at" : ""}
            ${hasOwnershipTransfer ? ", ot.status AS ownership_transfer_status, ot.created_at AS ownership_transfer_created_at, ot.responded_at AS ownership_transfer_responded_at" : ""}
     FROM notifications n
     ${hasActor ? "LEFT JOIN users a ON a.user_id = n.actor_user_id" : ""}
     ${hasTask ? "LEFT JOIN tasks t ON t.task_id = n.task_id" : ""}
     ${hasMeeting ? "LEFT JOIN meetings m ON m.meeting_id = n.meeting_id" : ""}
     ${joinProject ? `LEFT JOIN projects p ON p.project_id = COALESCE(${projectKey})` : ""}
     ${joinWorkspace ? `LEFT JOIN workspaces w ON w.workspace_id = COALESCE(${workspaceKey})` : ""}
     ${hasInvitation ? "LEFT JOIN workspace_invitations wi ON wi.workspace_invitation_id = n.invitation_id" : ""}
     ${hasOwnershipTransfer ? "LEFT JOIN workspace_ownership_transfers ot ON ot.ownership_transfer_id = n.ownership_transfer_id" : ""}
     WHERE n.\`${recipientCol}\` = ?
     ORDER BY n.notification_id DESC`,
    [userId]
  );
  return rows.map(mapRow);
}

export async function getNotificationForUser(
  notificationId: number,
  userId: number
): Promise<NotificationRecord | null> {
  const items = await listNotifications(userId);
  return items.find((item) => item.notification_id === notificationId) ?? null;
}

export async function markNotificationRead(id: number, userId: number) {
  const recipientCol = await recipientColumn();
  await getPool().execute(
    `UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND \`${recipientCol}\` = ?`,
    [id, userId]
  );
}

export async function markAllNotificationsRead(userId: number) {
  const recipientCol = await recipientColumn();
  await getPool().execute(
    `UPDATE notifications SET is_read = 1 WHERE \`${recipientCol}\` = ?`,
    [userId]
  );
}

export async function deleteNotification(id: number, userId: number) {
  const recipientCol = await recipientColumn();
  await getPool().execute(
    `DELETE FROM notifications WHERE notification_id = ? AND \`${recipientCol}\` = ?`,
    [id, userId]
  );
}

export async function deleteAllNotifications(userId: number) {
  const recipientCol = await recipientColumn();
  await getPool().execute(`DELETE FROM notifications WHERE \`${recipientCol}\` = ?`, [userId]);
}

export type NotificationInsertInput = {
  userId: number;
  actorUserId?: number | null;
  type: string;
  title: string;
  message: string;
  workspaceId?: number | null;
  projectId?: number | null;
  meetingId?: number | null;
  taskId?: number | null;
  invitationId?: number | null;
  ownershipTransferId?: number | null;
  link?: string | null;
  skipSelf?: boolean;
};

export type NotificationInsertResult = {
  notification_id: number;
  user_id: number;
  skipped?: boolean;
};

export async function insertNotificationRow(
  input: NotificationInsertInput,
  db: Queryable = getPool()
): Promise<NotificationInsertResult> {
  const skipSelf = input.skipSelf !== false;
  if (skipSelf && input.actorUserId && input.actorUserId === input.userId) {
    return { notification_id: 0, user_id: input.userId, skipped: true };
  }
  await ensureNotificationEventColumns();
  const cols = await getColumns("notifications");
  const recipientCol = await recipientColumn();
  if (input.invitationId && cols.has("invitation_id")) {
    const [existing] = await db.execute<RowDataPacket[]>(
      `SELECT notification_id FROM notifications
       WHERE \`${recipientCol}\` = ? AND invitation_id = ?
       LIMIT 1`,
      [input.userId, input.invitationId]
    );
    if (existing[0]) {
      return {
        notification_id: asNumber(existing[0].notification_id),
        user_id: input.userId,
      };
    }
  }
  if (
    input.meetingId &&
    cols.has("meeting_id") &&
    input.type === NOTIFICATION_TYPES.meetingInvitation
  ) {
    const typeCol = cols.has("event_type")
      ? "event_type"
      : cols.has("notification_type")
        ? "notification_type"
        : cols.has("type")
          ? "type"
          : null;
    if (typeCol) {
      const [existing] = await db.execute<RowDataPacket[]>(
        `SELECT notification_id FROM notifications
         WHERE \`${recipientCol}\` = ? AND meeting_id = ? AND \`${typeCol}\` IN (?, ?, ?)
         LIMIT 1`,
        [
          input.userId,
          input.meetingId,
          input.type,
          uiTypeForNotification(input.type),
          "meeting",
        ]
      );
      if (existing[0]) {
        return {
          notification_id: asNumber(existing[0].notification_id),
          user_id: input.userId,
        };
      }
    }
  }

  const typeValue = cols.has("type")
    ? await valueForTypeColumn("type", input.type)
    : input.type;
  const notificationTypeValue = cols.has("notification_type")
    ? await valueForTypeColumn("notification_type", input.type)
    : input.type;
  const eventTypeValue = cols.has("event_type")
    ? await valueForTypeColumn("event_type", input.type)
    : input.type;

  const id = await insertRow(
    "notifications",
    {
      user_id: input.userId,
      receiver_id: input.userId,
      recipient_id: input.userId,
      actor_user_id: input.actorUserId ?? null,
      sender_id: input.actorUserId ?? null,
      from_user_id: input.actorUserId ?? null,
      title: input.title,
      description: input.message,
      message: input.message,
      body: input.message,
      type: typeValue,
      notification_type: notificationTypeValue,
      event_type: eventTypeValue,
      link: input.link ?? null,
      is_read: 0,
      read: 0,
      workspace_id: input.workspaceId ?? null,
      project_id: input.projectId ?? null,
      meeting_id: input.meetingId ?? null,
      task_id: input.taskId ?? null,
      invitation_id: input.invitationId ?? null,
      ownership_transfer_id: input.ownershipTransferId ?? null,
    },
    db
  );
  let notificationId = asNumber(id);
  if (!notificationId) {
    const [idRows] = await db.execute<RowDataPacket[]>(
      `SELECT LAST_INSERT_ID() AS id`
    );
    notificationId = asNumber(idRows[0]?.id);
  }
  if (!notificationId) {
    throw new HttpError(500, "Unable to create notification");
  }
  console.info("[createNotification]", {
    notification_id: notificationId,
    user_id: input.userId,
    actor_user_id: input.actorUserId ?? null,
    type: input.type,
    meeting_id: input.meetingId ?? null,
    workspace_id: input.workspaceId ?? null,
  });
  return { notification_id: notificationId, user_id: input.userId };
}

export async function insertMeetingInvitationNotification(
  input: {
    receiverUserId: number;
    senderUserId: number;
    meetingId: number;
    workspaceId: number | null;
    projectId: number | null;
    title: string;
    message: string;
    link: string;
  },
  db: Queryable = getPool()
): Promise<{ notification_id: number }> {
  if (input.receiverUserId === input.senderUserId) {
    return { notification_id: 0 };
  }
  const [result] = await db.execute<ResultSetHeader>(
    `INSERT INTO notifications (
        user_id, title, message, notification_type, is_read, created_at,
        actor_user_id, workspace_id, project_id, meeting_id,
        event_type, link, description
      ) VALUES (?, ?, ?, 'meeting_invitation', 0, NOW(), ?, ?, ?, ?, 'meeting_invitation', ?, ?)`,
    [
      input.receiverUserId,
      input.title,
      input.message,
      input.senderUserId,
      input.workspaceId,
      input.projectId,
      input.meetingId,
      input.link,
      input.message,
    ]
  );
  let notificationId = asNumber(result.insertId);
  if (!notificationId) {
    const [idRows] = await db.execute<RowDataPacket[]>(
      `SELECT LAST_INSERT_ID() AS id`
    );
    notificationId = asNumber(idRows[0]?.id);
  }
  if (!notificationId) {
    throw new HttpError(500, "Unable to create meeting invitation notification");
  }
  return { notification_id: notificationId };
}

export async function createNotification(
  input: NotificationInsertInput
): Promise<NotificationRecord | null> {
  const inserted = await insertNotificationRow(input);
  if (inserted.skipped || !inserted.notification_id) return null;
  const record = await getNotificationForUser(inserted.notification_id, input.userId);
  if (record) {
    await emitToUser(input.userId, REALTIME_EVENTS.notificationNew, {
      notification: record,
    });
  } else {
    console.error("[createNotification] inserted but could not reload", inserted);
  }
  return record;
}

export async function assertNotificationOwner(id: number, userId: number) {
  const recipientCol = await recipientColumn();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT notification_id FROM notifications WHERE notification_id = ? AND \`${recipientCol}\` = ? LIMIT 1`,
    [id, userId]
  );
  if (!rows[0]) throw new HttpError(404, "Notification not found");
}

export { pickCol };
