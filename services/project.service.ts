import type { RowDataPacket } from "mysql2";

import { getPool, withTransaction, type Queryable } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { asNumber, asSqlDate, asString, insertRow, pickCol, type SqlParam, type SqlParams } from "@/lib/schema";
import { isDuplicateError } from "@/lib/api-response";
import { mapProjectStatusToDb, mapProjectStatusToUi } from "@/lib/project-status";
import { firstName, NOTIFICATION_TYPES } from "@/lib/notification-types";
import { createNotification } from "@/services/notification.service";
import { assertUserExists, getPublicUserById } from "@/services/user.service";
import {
  assertWorkspaceAccess,
  isWorkspaceMember,
  resolveWorkspaceOwnerId,
} from "@/services/workspace.service";

export type ProjectMemberRecord = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  project_role: string;
};

export type ProjectRecord = {
  project_id: number;
  workspace_id: number;
  title: string;
  description: string;
  status: string;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  members: ProjectMemberRecord[];
};

async function titleCol() {
  return (await pickCol("projects", ["title", "project_name", "name"])) ?? "title";
}

export async function canAccessProject(
  projectId: number,
  userId: number
): Promise<boolean> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT p.project_id, p.workspace_id
     FROM projects p
     WHERE p.project_id = ?
     LIMIT 1`,
    [projectId]
  );
  const row = rows[0];
  if (!row) return false;
  const [pm] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM project_members WHERE project_id = ? AND user_id = ? LIMIT 1`,
    [projectId, userId]
  );
  if (pm[0]) return true;
  return isWorkspaceMember(asNumber(row.workspace_id), userId);
}

export async function assertProjectAccess(projectId: number, userId: number) {
  if (!(await canAccessProject(projectId, userId))) {
    throw new HttpError(403, "You do not have access to this project");
  }
}

export async function getProjectRow(projectId: number): Promise<RowDataPacket> {
  const title = await titleCol();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM projects WHERE project_id = ? LIMIT 1`,
    [projectId]
  );
  if (!rows[0]) throw new HttpError(404, "Project not found");
  return { ...rows[0], title: rows[0][title] ?? rows[0].title };
}

export async function alignProjectsWithWorkspaceOwner(
  workspaceId: number,
  ownerUserId?: number,
  db: Queryable = getPool()
) {
  const ownerId =
    ownerUserId && ownerUserId > 0
      ? ownerUserId
      : await resolveWorkspaceOwnerId(workspaceId, db);
  if (!ownerId) return;

  await db.execute(
    `UPDATE project_members pm
     INNER JOIN projects p ON p.project_id = pm.project_id
     SET pm.project_role = CASE WHEN pm.user_id = ? THEN 'owner' ELSE 'member' END
     WHERE p.workspace_id = ?`,
    [ownerId, workspaceId]
  );

  const [projects] = await db.execute<RowDataPacket[]>(
    `SELECT project_id FROM projects WHERE workspace_id = ?`,
    [workspaceId]
  );
  for (const project of projects) {
    const projectId = asNumber(project.project_id);
    const [existing] = await db.execute<RowDataPacket[]>(
      `SELECT user_id FROM project_members
       WHERE project_id = ? AND user_id = ? LIMIT 1`,
      [projectId, ownerId]
    );
    if (existing[0]) continue;
    try {
      await insertRow(
        "project_members",
        {
          project_id: projectId,
          user_id: ownerId,
          project_role: "owner",
        },
        db
      );
    } catch (error) {
      if (!isDuplicateError(error)) throw error;
    }
  }
}

function roleForWorkspaceOwner(userId: number, ownerId: number, fallback: string) {
  if (ownerId > 0 && userId === ownerId) return "owner";
  if (ownerId > 0) return "member";
  return asString(fallback, "member").toLowerCase() === "owner" ? "owner" : "member";
}

export async function listProjectMembers(
  projectId: number
): Promise<ProjectMemberRecord[]> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT u.user_id, u.full_name, u.email, u.profile_image, pm.project_role,
            p.workspace_id
     FROM project_members pm
     JOIN users u ON u.user_id = pm.user_id
     JOIN projects p ON p.project_id = pm.project_id
     WHERE pm.project_id = ?`,
    [projectId]
  );
  const workspaceId = asNumber(rows[0]?.workspace_id);
  const ownerId = workspaceId
    ? await resolveWorkspaceOwnerId(workspaceId)
    : 0;
  return rows.map((row) => ({
    user_id: asNumber(row.user_id),
    full_name: asString(row.full_name),
    email: asString(row.email),
    profile_image: row.profile_image ? asString(row.profile_image) : null,
    project_role: roleForWorkspaceOwner(
      asNumber(row.user_id),
      ownerId,
      asString(row.project_role, "member")
    ),
  }));
}

export async function listProjectsForUser(
  userId: number,
  workspaceId?: number
): Promise<ProjectRecord[]> {
  const title = await titleCol();
  const startCol = await pickCol("projects", ["start_date", "startDate"]);
  const dueCol = await pickCol("projects", ["due_date", "dueDate", "deadline"]);
  const progressCol = await pickCol("projects", ["progress"]);
  const extra = [
    startCol ? `p.\`${startCol}\` AS start_date` : null,
    dueCol ? `p.\`${dueCol}\` AS due_date` : null,
    progressCol ? `p.\`${progressCol}\` AS progress` : null,
  ].filter(Boolean);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT p.project_id, p.workspace_id, p.\`${title}\` AS title,
            p.description, p.status${extra.length ? `, ${extra.join(", ")}` : ""}
     FROM projects p
     LEFT JOIN project_members pm ON pm.project_id = p.project_id
     LEFT JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
     WHERE (pm.user_id = ? OR wm.user_id = ?)
     ${workspaceId ? "AND p.workspace_id = ?" : ""}
     ORDER BY p.project_id DESC`,
    workspaceId ? [userId, userId, workspaceId] : [userId, userId]
  );
  const projects: ProjectRecord[] = [];
  const alignedWorkspaces = new Set<number>();
  for (const row of rows) {
    const workspaceId = asNumber(row.workspace_id);
    if (workspaceId && !alignedWorkspaces.has(workspaceId)) {
      alignedWorkspaces.add(workspaceId);
      await alignProjectsWithWorkspaceOwner(workspaceId);
    }
    projects.push({
      project_id: asNumber(row.project_id),
      workspace_id: asNumber(row.workspace_id),
      title: asString(row.title),
      description: asString(row.description),
      status: asString(row.status, "planning"),
      progress: asNumber(row.progress),
      start_date: asSqlDate(row.start_date),
      due_date: asSqlDate(row.due_date),
      members: await listProjectMembers(asNumber(row.project_id)),
    });
  }
  return projects;
}

export async function getProjectForUser(
  projectId: number,
  userId: number
): Promise<ProjectRecord> {
  const row = await getProjectRow(projectId);
  await assertProjectAccess(projectId, userId);
  await alignProjectsWithWorkspaceOwner(asNumber(row.workspace_id));
  const startCol = await pickCol("projects", ["start_date", "startDate"]);
  const dueCol = await pickCol("projects", ["due_date", "dueDate", "deadline"]);
  const progressCol = await pickCol("projects", ["progress"]);
  return {
    project_id: asNumber(row.project_id),
    workspace_id: asNumber(row.workspace_id),
    title: asString(row.title),
    description: asString(row.description),
    status: asString(row.status, "planning"),
    progress: progressCol ? asNumber(row[progressCol] ?? 0) : 0,
    start_date: startCol ? asSqlDate(row[startCol]) : null,
    due_date: dueCol ? asSqlDate(row[dueCol]) : null,
    members: await listProjectMembers(projectId),
  };
}

export async function createProject(
  userId: number,
  input: {
    workspace_id: number;
    title: string;
    description: string;
    status?: string;
    start_date?: string | null;
    due_date?: string | null;
    member_ids?: number[];
  }
): Promise<ProjectRecord> {
  await assertWorkspaceAccess(input.workspace_id, userId);
  const workspaceOwnerId = await resolveWorkspaceOwnerId(input.workspace_id);
  const memberIds = [...new Set(input.member_ids ?? [])];
  for (const memberId of memberIds) {
    if (memberId === userId) continue;
    if (!(await isWorkspaceMember(input.workspace_id, memberId))) {
      throw new HttpError(400, "User is not a member of this workspace");
    }
    await assertUserExists(memberId);
  }
  const title = await titleCol();
  const addedMemberIds: number[] = [];
  const projectId = await withTransaction(async (conn) => {
    const id = await insertRow(
      "projects",
      {
        workspace_id: input.workspace_id,
        [title]: input.title,
        description: input.description,
        status: mapProjectStatusToDb(input.status) ?? "planning",
        start_date: asSqlDate(input.start_date),
        due_date: asSqlDate(input.due_date),
        created_by: userId,
      },
      conn
    );
    await insertRow(
      "project_members",
      {
        project_id: id,
        user_id: userId,
        project_role: userId === workspaceOwnerId ? "owner" : "member",
      },
      conn
    );
    if (workspaceOwnerId && workspaceOwnerId !== userId) {
      try {
        await insertRow(
          "project_members",
          {
            project_id: id,
            user_id: workspaceOwnerId,
            project_role: "owner",
          },
          conn
        );
      } catch (error) {
        if (!isDuplicateError(error)) throw error;
      }
    }
    for (const memberId of memberIds) {
      if (memberId === userId || memberId === workspaceOwnerId) continue;
      try {
        await insertRow(
          "project_members",
          {
            project_id: id,
            user_id: memberId,
            project_role: "member",
          },
          conn
        );
        addedMemberIds.push(memberId);
      } catch (error) {
        if (isDuplicateError(error)) continue;
        throw error;
      }
    }
    return id;
  });

  const actor = await getPublicUserById(userId);
  const workspace = await (
    await import("@/services/workspace.service")
  ).getWorkspaceById(input.workspace_id);
  for (const memberId of addedMemberIds) {
    await createNotification({
      userId: memberId,
      actorUserId: userId,
      type: NOTIFICATION_TYPES.projectMemberAdded,
      title: `${firstName(actor.full_name)} added you to project ${input.title}`,
      message: workspace.name,
      workspaceId: input.workspace_id,
      projectId,
      link: `/projects/${projectId}`,
    });
  }
  return getProjectForUser(projectId, userId);
}

export async function updateProject(
  projectId: number,
  userId: number,
  patch: Record<string, unknown>
): Promise<ProjectRecord> {
  await assertProjectAccess(projectId, userId);
  const before = await getProjectRow(projectId);
  const title = await titleCol();
  const sets: string[] = [];
  const params: SqlParams = [];
  if (typeof patch.title === "string") {
    sets.push(`\`${title}\` = ?`);
    params.push(patch.title);
  }
  if (typeof patch.description === "string") {
    sets.push("description = ?");
    params.push(patch.description);
  }
  if (typeof patch.status === "string") {
    sets.push("status = ?");
    params.push(mapProjectStatusToDb(patch.status) ?? "planning");
  }
  if (typeof patch.progress === "number") {
    sets.push("progress = ?");
    params.push(patch.progress);
  }
  if (patch.start_date !== undefined) {
    const startCol = await pickCol("projects", ["start_date", "startDate"]);
    if (startCol) {
      sets.push(`\`${startCol}\` = ?`);
      params.push(asSqlDate(patch.start_date) as SqlParam);
    }
  }
  if (patch.due_date !== undefined) {
    const dueCol = await pickCol("projects", ["due_date", "dueDate", "deadline"]);
    if (dueCol) {
      sets.push(`\`${dueCol}\` = ?`);
      params.push(asSqlDate(patch.due_date) as SqlParam);
    }
  }
  if (sets.length) {
    params.push(projectId);
    await getPool().execute(
      `UPDATE projects SET ${sets.join(", ")} WHERE project_id = ?`,
      params
    );
  }
  const next = await getProjectForUser(projectId, userId);
  if (sets.length) {
    try {
      await notifyProjectUpdated(userId, before, next);
    } catch (error) {
      console.error("[updateProject] notify failed", error);
    }
  }
  return next;
}

async function notifyProjectUpdated(
  actorUserId: number,
  before: RowDataPacket,
  next: ProjectRecord
) {
  const statusChanged =
    mapProjectStatusToDb(asString(before.status)) !==
    mapProjectStatusToDb(next.status);
  const dueChanged = (asSqlDate(before.due_date) || "") !== (next.due_date || "");
  const titleChanged = asString(before.title) !== next.title;
  const descriptionChanged = asString(before.description) !== next.description;
  if (!statusChanged && !dueChanged && !titleChanged && !descriptionChanged) {
    return;
  }

  const recipientIds = [
    ...new Set(
      next.members
        .map((member) => member.user_id)
        .filter((id) => id > 0 && id !== actorUserId)
    ),
  ];
  if (recipientIds.length === 0) return;

  const actor = await getPublicUserById(actorUserId);
  const workspace = await (
    await import("@/services/workspace.service")
  ).getWorkspaceById(next.workspace_id);
  const actorName = firstName(actor.full_name);
  let title = `${actorName} updated project ${next.title}`;
  if (statusChanged && !dueChanged && !titleChanged) {
    title = `${actorName} changed the status of ${next.title} to ${mapProjectStatusToUi(next.status)}`;
  } else if (dueChanged && !statusChanged && !titleChanged) {
    title = `${actorName} changed the due date of ${next.title}`;
  }
  const message = [workspace.name, next.due_date ? `Due ${next.due_date}` : ""]
    .filter(Boolean)
    .join(" · ");

  for (const userId of recipientIds) {
    await createNotification({
      userId,
      actorUserId,
      type: NOTIFICATION_TYPES.projectUpdated,
      title,
      message,
      workspaceId: next.workspace_id,
      projectId: next.project_id,
      link: `/projects/${next.project_id}`,
    });
  }
}

export async function deleteProject(projectId: number, userId: number) {
  const row = await getProjectRow(projectId);
  await assertProjectAccess(projectId, userId);
  const ownerId = await resolveWorkspaceOwnerId(asNumber(row.workspace_id));
  if (ownerId !== userId) {
    throw new HttpError(
      403,
      "Only the workspace owner can delete this project."
    );
  }
  await getPool().execute(`DELETE FROM projects WHERE project_id = ?`, [
    projectId,
  ]);
}

function isProjectOwnerRole(role: string) {
  return role.trim().toLowerCase() === "owner";
}

export async function addProjectMember(
  projectId: number,
  currentUserId: number,
  memberUserId: number
): Promise<ProjectMemberRecord> {
  const row = await getProjectRow(projectId);
  const workspaceId = asNumber(row.workspace_id);
  await assertProjectAccess(projectId, currentUserId);
  await assertUserExists(memberUserId);
  if (!(await isWorkspaceMember(workspaceId, memberUserId))) {
    throw new HttpError(400, "User is not a member of this workspace");
  }
  const [existing] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM project_members WHERE project_id = ? AND user_id = ? LIMIT 1`,
    [projectId, memberUserId]
  );
  if (existing[0]) {
    throw new HttpError(409, "User is already a member");
  }
  try {
    await insertRow("project_members", {
      project_id: projectId,
      user_id: memberUserId,
      project_role: "member",
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      throw new HttpError(409, "User is already a member");
    }
    throw error;
  }
  const members = await listProjectMembers(projectId);
  const added = members.find((item) => item.user_id === memberUserId);
  if (!added) throw new HttpError(500, "Unable to add member");
  const actor = await getPublicUserById(currentUserId);
  const workspace = await (
    await import("@/services/workspace.service")
  ).getWorkspaceById(asNumber(row.workspace_id));
  await createNotification({
    userId: memberUserId,
    actorUserId: currentUserId,
    type: NOTIFICATION_TYPES.projectMemberAdded,
    title: `${firstName(actor.full_name)} added you to project ${asString(row.title)}`,
    message: workspace.name,
    workspaceId: asNumber(row.workspace_id),
    projectId,
    link: `/projects/${projectId}`,
  });
  return added;
}

export async function removeProjectMember(
  projectId: number,
  currentUserId: number,
  memberUserId: number
) {
  const row = await getProjectRow(projectId);
  await assertProjectAccess(projectId, currentUserId);
  const members = await listProjectMembers(projectId);
  const target = members.find((member) => member.user_id === memberUserId);
  if (!target) {
    throw new HttpError(404, "Member not found");
  }
  const ownerCount = members.filter((member) =>
    isProjectOwnerRole(member.project_role)
  ).length;
  if (isProjectOwnerRole(target.project_role) && ownerCount <= 1) {
    throw new HttpError(400, "Cannot remove the project owner");
  }
  await getPool().execute(
    `DELETE FROM project_members WHERE project_id = ? AND user_id = ?`,
    [projectId, memberUserId]
  );
  if (memberUserId !== currentUserId) {
    const actor = await getPublicUserById(currentUserId);
    const workspace = await (
      await import("@/services/workspace.service")
    ).getWorkspaceById(asNumber(row.workspace_id));
    await createNotification({
      userId: memberUserId,
      actorUserId: currentUserId,
      type: NOTIFICATION_TYPES.projectMemberRemoved,
      title: `${firstName(actor.full_name)} removed you from project ${asString(row.title)}`,
      message: workspace.name,
      workspaceId: asNumber(row.workspace_id),
      projectId,
      link: "/projects",
    });
  }
}
