import type { RowDataPacket } from "mysql2";

import { getPool, withTransaction } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asSqlDate,
  asString,
  ensureTaskCommentsTable,
  ensureTaskStatusColumn,
  insertRow,
  pickCol,
  type SqlParam,
  type SqlParams,
} from "@/lib/schema";
import { mapTaskStatusToDb, mapTaskStatusToUi, mapTaskPriorityToDb } from "@/lib/task-status";
import { assertProjectAccess, canAccessProject, getProjectRow, listProjectMembers } from "@/services/project.service";
import { isWorkspaceMember, resolveWorkspaceOwnerId } from "@/services/workspace.service";
import { assertMeetingAccess, getMeetingRow } from "@/services/meeting.service";
import { firstName, NOTIFICATION_TYPES } from "@/lib/notification-types";
import { mentionedUserIds, mentionsToPlainText } from "@/lib/comment-mentions";
import { createNotification } from "@/services/notification.service";
import { getPublicUserById } from "@/services/user.service";

export type TaskRecord = {
  task_id: number;
  project_id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  assigned_to: number | null;
  assignee_name: string | null;
  assignee_image: string | null;
  due_date: string | null;
  created_at: string | null;
};

function mapStatusToUi(status: string): string {
  return mapTaskStatusToUi(status);
}

function mapStatusToDb(status?: string): string | undefined {
  return mapTaskStatusToDb(status);
}

function mapPriorityToDb(priority?: string): string | undefined {
  if (!priority) return undefined;
  return mapTaskPriorityToDb(priority);
}

export async function listTasksForUser(
  userId: number,
  filters: {
    project_id?: number;
    workspace_id?: number;
    status?: string;
    assigned_to?: string;
    priority?: string;
  }
): Promise<TaskRecord[]> {
  await ensureTaskStatusColumn();
  const conditions = [
    `(t.assigned_to = ? OR t.created_by = ? OR pm.user_id = ? OR wm.user_id = ?)`,
  ];
  const params: SqlParams = [userId, userId, userId, userId];
  if (filters.project_id) {
    conditions.push("t.project_id = ?");
    params.push(filters.project_id);
  }
  if (filters.workspace_id && filters.workspace_id > 0) {
    conditions.push("p.workspace_id = ?");
    params.push(filters.workspace_id);
  }
  const status = mapStatusToDb(filters.status);
  if (status) {
    conditions.push("t.status = ?");
    params.push(status);
  }
  if (filters.assigned_to === "me") {
    conditions.push("t.assigned_to = ?");
    params.push(userId);
  } else if (filters.assigned_to && /^\d+$/.test(filters.assigned_to)) {
    conditions.push("t.assigned_to = ?");
    params.push(Number(filters.assigned_to));
  }
  const priority = mapPriorityToDb(filters.priority);
  if (priority) {
    conditions.push("t.priority = ?");
    params.push(priority);
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT t.*, u.full_name AS assignee_name, u.profile_image AS assignee_image
     FROM tasks t
     LEFT JOIN users u ON u.user_id = t.assigned_to
     LEFT JOIN project_members pm ON pm.project_id = t.project_id
     LEFT JOIN projects p ON p.project_id = t.project_id
     LEFT JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY t.task_id DESC`,
    params
  );
  return rows.map(mapTask);
}

function mapTask(row: RowDataPacket): TaskRecord {
  return {
    task_id: asNumber(row.task_id),
    project_id: asNumber(row.project_id),
    title: asString(row.title),
    description: asString(row.description),
    status: mapStatusToUi(asString(row.status, "todo")),
    priority: mapTaskPriorityToDb(asString(row.priority, "medium")),
    assigned_to: row.assigned_to ? asNumber(row.assigned_to) : null,
    assignee_name: row.assignee_name ? asString(row.assignee_name) : null,
    assignee_image: row.assignee_image ? asString(row.assignee_image) : null,
    due_date: asSqlDate(row.due_date),
    created_at: row.created_at ? asString(row.created_at) : null,
  };
}

export async function getTaskForUser(taskId: number, userId: number) {
  await ensureTaskStatusColumn();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT t.*, u.full_name AS assignee_name, u.profile_image AS assignee_image
     FROM tasks t
     LEFT JOIN users u ON u.user_id = t.assigned_to
     WHERE t.task_id = ?
     LIMIT 1`,
    [taskId]
  );
  if (!rows[0]) throw new HttpError(404, "Task not found");
  await assertProjectAccess(asNumber(rows[0].project_id), userId);
  return mapTask(rows[0]);
}

async function assertTaskAssignee(projectId: number, assigneeUserId: number) {
  const project = await getProjectRow(projectId);
  const workspaceId = asNumber(project.workspace_id);
  if (!(await isWorkspaceMember(workspaceId, assigneeUserId))) {
    throw new HttpError(400, "Assignee is not a member of this workspace");
  }
  const projectMembers = await listProjectMembers(projectId);
  if (
    projectMembers.length > 0 &&
    !projectMembers.some((member) => member.user_id === assigneeUserId)
  ) {
    throw new HttpError(400, "Assignee is not a member of this project");
  }
}

async function notifyTaskEvent(
  actorUserId: number,
  task: TaskRecord,
  type: string,
  title: string,
  extra?: string
) {
  if (!task.assigned_to || task.assigned_to === actorUserId) return;
  const project = await getProjectRow(task.project_id);
  const workspace = await (
    await import("@/services/workspace.service")
  ).getWorkspaceById(asNumber(project.workspace_id));
  const due = task.due_date ? `Due ${task.due_date}` : "";
  await createNotification({
    userId: task.assigned_to,
    actorUserId,
    type,
    title,
    message: [workspace.name, extra ?? due].filter(Boolean).join(" · "),
    workspaceId: asNumber(project.workspace_id),
    projectId: task.project_id,
    taskId: task.task_id,
    link: `/tasks/${task.task_id}`,
  });
}

async function notifyTaskAssigned(actorUserId: number, task: TaskRecord) {
  await notifyTaskEvent(
    actorUserId,
    task,
    NOTIFICATION_TYPES.taskAssigned,
    `You were assigned a new task: ${task.title}`
  );
}

function commentPreview(body: string) {
  const text = mentionsToPlainText(body).replace(/\s+/g, " ").trim();
  if (text.length <= 140) return text;
  return `${text.slice(0, 139).trimEnd()}…`;
}

async function notifyTaskComment(
  actorUserId: number,
  task: TaskRecord,
  body: string
) {
  const [createdRows] = await getPool().execute<RowDataPacket[]>(
    `SELECT created_by FROM tasks WHERE task_id = ? LIMIT 1`,
    [task.task_id]
  );
  const [commenterRows] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT user_id FROM task_comments WHERE task_id = ?`,
    [task.task_id]
  );
  const mentioned = mentionedUserIds(body);
  const recipientIds = new Set<number>(mentioned);
  if (task.assigned_to) recipientIds.add(task.assigned_to);
  const createdBy = asNumber(createdRows[0]?.created_by);
  if (createdBy > 0) recipientIds.add(createdBy);
  for (const row of commenterRows) {
    const id = asNumber(row.user_id);
    if (id > 0) recipientIds.add(id);
  }
  recipientIds.delete(actorUserId);
  if (recipientIds.size === 0) return;

  const actor = await getPublicUserById(actorUserId);
  const project = await getProjectRow(task.project_id);
  const workspace = await (
    await import("@/services/workspace.service")
  ).getWorkspaceById(asNumber(project.workspace_id));
  const message = commentPreview(body) || workspace.name;
  const mentionedSet = new Set(mentioned);

  for (const userId of recipientIds) {
    if (!(await canAccessProject(task.project_id, userId))) continue;
    const title = mentionedSet.has(userId)
      ? `${firstName(actor.full_name)} mentioned you on ${task.title}`
      : `${firstName(actor.full_name)} commented on ${task.title}`;
    await createNotification({
      userId,
      actorUserId,
      type: NOTIFICATION_TYPES.taskCommented,
      title,
      message,
      workspaceId: asNumber(project.workspace_id),
      projectId: task.project_id,
      taskId: task.task_id,
      link: `/tasks/${task.task_id}`,
    });
  }
}

export async function createTask(
  userId: number,
  input: {
    project_id: number;
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    assigned_to?: number | null;
    due_date?: string | null;
  }
) {
  await ensureTaskStatusColumn();
  await assertProjectAccess(input.project_id, userId);
  const assignedTo = input.assigned_to ?? userId;
  await assertTaskAssignee(input.project_id, assignedTo);
  const id = await insertRow("tasks", {
    project_id: input.project_id,
    title: input.title,
    description: input.description ?? "",
    status: mapStatusToDb(input.status) ?? "todo",
    priority: mapPriorityToDb(input.priority) ?? "medium",
    assigned_to: assignedTo,
    due_date: asSqlDate(input.due_date),
    created_by: userId,
  });
  const task = await getTaskForUser(id, userId);
  await notifyTaskAssigned(userId, task);
  return task;
}

async function assertCanManageTask(task: TaskRecord, userId: number) {
  if (task.assigned_to === userId) return;
  const project = await getProjectRow(task.project_id);
  const ownerId = await resolveWorkspaceOwnerId(
    asNumber(project.workspace_id)
  );
  if (ownerId === userId) return;
  throw new HttpError(
    403,
    "Only the assigned person or workspace owner can change this task."
  );
}

export async function updateTask(
  taskId: number,
  userId: number,
  patch: Record<string, unknown>
) {
  await ensureTaskStatusColumn();
  const current = await getTaskForUser(taskId, userId);
  await assertCanManageTask(current, userId);
  const sets: string[] = [];
  const params: SqlParams = [];
  if (typeof patch.title === "string") {
    sets.push("title = ?");
    params.push(patch.title);
  }
  if (patch.description !== undefined) {
    sets.push("description = ?");
    params.push(String(patch.description ?? ""));
  }
  if (typeof patch.status === "string") {
    sets.push("status = ?");
    params.push((mapStatusToDb(patch.status) ?? "todo") as SqlParam);
  }
  if (typeof patch.priority === "string") {
    sets.push("priority = ?");
    params.push((mapPriorityToDb(patch.priority) ?? "medium") as SqlParam);
  }
  if (patch.assigned_to !== undefined) {
    if (patch.assigned_to) {
      await assertTaskAssignee(current.project_id, Number(patch.assigned_to));
    }
    sets.push("assigned_to = ?");
    params.push(patch.assigned_to as SqlParam);
  }
  if (patch.due_date !== undefined) {
    sets.push("due_date = ?");
    params.push(asSqlDate(patch.due_date) as SqlParam);
  }
  if (sets.length) {
    params.push(current.task_id);
    await getPool().execute(
      `UPDATE tasks SET ${sets.join(", ")} WHERE task_id = ?`,
      params
    );
  }
  const next = await getTaskForUser(taskId, userId);
  const actor = await getPublicUserById(userId);
  const assignedChanged =
    patch.assigned_to !== undefined &&
    Number(patch.assigned_to) !== Number(current.assigned_to) &&
    next.assigned_to;
  const dueChanged =
    patch.due_date !== undefined &&
    String(patch.due_date ?? "") !== String(current.due_date ?? "");
  const completed =
    typeof patch.status === "string" &&
    mapStatusToDb(patch.status) === "done" &&
    mapStatusToDb(current.status) !== "done";
  if (assignedChanged) {
    await notifyTaskAssigned(userId, next);
  } else if (dueChanged) {
    await notifyTaskEvent(
      userId,
      next,
      NOTIFICATION_TYPES.taskUpdated,
      `${firstName(actor.full_name)} changed the deadline for ${next.title}`
    );
  } else if (completed) {
    await notifyTaskEvent(
      userId,
      next,
      NOTIFICATION_TYPES.taskUpdated,
      `${firstName(actor.full_name)} marked ${next.title} as completed`
    );
  }
  return next;
}

export async function deleteTask(taskId: number, userId: number) {
  const task = await getTaskForUser(taskId, userId);
  await assertCanManageTask(task, userId);
  await getPool().execute(`DELETE FROM tasks WHERE task_id = ?`, [taskId]);
}

export async function convertActionItemToTask(
  actionItemId: number,
  userId: number,
  input: {
    project_id?: number;
    title?: string;
    due_date?: string | null;
    assigned_to?: number | null;
  }
) {
  const idCol = (await pickCol("ai_action_items", ["action_item_id", "id"])) ?? "action_item_id";
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM ai_action_items WHERE \`${idCol}\` = ? LIMIT 1`,
    [actionItemId]
  );
  const item = rows[0];
  if (!item) throw new HttpError(404, "Action item not found");
  const meetingId = asNumber(item.meeting_id);
  await assertMeetingAccess(meetingId, userId);
  const meeting = await getMeetingRow(meetingId);
  const projectId = input.project_id ?? asNumber(meeting.project_id);
  await assertProjectAccess(projectId, userId);
  const project = await getProjectRow(projectId);
  void project;

  return withTransaction(async (conn) => {
    const taskId = await insertRow(
      "tasks",
      {
        project_id: projectId,
        title: input.title || asString(item.text),
        description: asString(item.text),
        status: "todo",
        priority: "medium",
        assigned_to: input.assigned_to ?? userId,
        due_date: asSqlDate(input.due_date),
        created_by: userId,
      },
      conn
    );
    const convertedCol =
      (await pickCol("ai_action_items", ["is_converted_to_task", "converted"])) ??
      "is_converted_to_task";
    const taskCol = (await pickCol("ai_action_items", ["task_id"])) ?? "task_id";
    await conn.execute(
      `UPDATE ai_action_items SET \`${convertedCol}\` = 1, \`${taskCol}\` = ? WHERE \`${idCol}\` = ?`,
      [taskId, actionItemId]
    );
    return { task_id: taskId, action_item_id: actionItemId };
  });
}

export type TaskCommentRecord = {
  comment_id: number;
  task_id: number;
  user_id: number;
  body: string;
  created_at: string | null;
  author_name: string;
  author_image: string | null;
};

function mapComment(row: RowDataPacket): TaskCommentRecord {
  return {
    comment_id: asNumber(row.comment_id),
    task_id: asNumber(row.task_id),
    user_id: asNumber(row.user_id),
    body: asString(row.body),
    created_at: row.created_at ? asString(row.created_at) : null,
    author_name: asString(row.author_name),
    author_image: row.author_image ? asString(row.author_image) : null,
  };
}

export async function listTaskComments(taskId: number, userId: number) {
  await getTaskForUser(taskId, userId);
  await ensureTaskCommentsTable();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT c.comment_id, c.task_id, c.user_id, c.body, c.created_at,
            u.full_name AS author_name, u.profile_image AS author_image
     FROM task_comments c
     JOIN users u ON u.user_id = c.user_id
     WHERE c.task_id = ?
     ORDER BY c.comment_id ASC`,
    [taskId]
  );
  return rows.map(mapComment);
}

export async function addTaskComment(
  taskId: number,
  userId: number,
  body: string
) {
  const task = await getTaskForUser(taskId, userId);
  await ensureTaskCommentsTable();
  const id = await insertRow("task_comments", {
    task_id: taskId,
    user_id: userId,
    body,
  });
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT c.comment_id, c.task_id, c.user_id, c.body, c.created_at,
            u.full_name AS author_name, u.profile_image AS author_image
     FROM task_comments c
     JOIN users u ON u.user_id = c.user_id
     WHERE c.comment_id = ?
     LIMIT 1`,
    [id]
  );
  if (!rows[0]) throw new HttpError(500, "Unable to save comment.");
  const comment = mapComment(rows[0]);
  try {
    await notifyTaskComment(userId, task, body);
  } catch (error) {
    console.error("[addTaskComment] notify failed", error);
  }
  return comment;
}

export { mapStatusToUi };
