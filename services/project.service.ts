import type { RowDataPacket } from "mysql2";

import { getPool, withTransaction } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { asNumber, asString, insertRow, pickCol, type SqlParam, type SqlParams } from "@/lib/schema";
import { isDuplicateError } from "@/lib/api-response";
import { firstName, NOTIFICATION_TYPES } from "@/lib/notification-types";
import { createNotification } from "@/services/notification.service";
import { assertUserExists, getPublicUserById } from "@/services/user.service";
import {
  assertCanManageWorkspace,
  assertWorkspaceAccess,
  isWorkspaceMember,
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

export async function listProjectMembers(
  projectId: number
): Promise<ProjectMemberRecord[]> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT u.user_id, u.full_name, u.email, u.profile_image, pm.project_role
     FROM project_members pm
     JOIN users u ON u.user_id = pm.user_id
     WHERE pm.project_id = ?`,
    [projectId]
  );
  return rows.map((row) => ({
    user_id: asNumber(row.user_id),
    full_name: asString(row.full_name),
    email: asString(row.email),
    profile_image: row.profile_image ? asString(row.profile_image) : null,
    project_role: asString(row.project_role, "member"),
  }));
}

export async function listProjectsForUser(
  userId: number,
  workspaceId?: number
): Promise<ProjectRecord[]> {
  const title = await titleCol();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT p.project_id, p.workspace_id, p.\`${title}\` AS title,
            p.description, p.status
     FROM projects p
     LEFT JOIN project_members pm ON pm.project_id = p.project_id
     LEFT JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
     WHERE (pm.user_id = ? OR wm.user_id = ?)
     ${workspaceId ? "AND p.workspace_id = ?" : ""}
     ORDER BY p.project_id DESC`,
    workspaceId ? [userId, userId, workspaceId] : [userId, userId]
  );
  const projects: ProjectRecord[] = [];
  for (const row of rows) {
    projects.push({
      project_id: asNumber(row.project_id),
      workspace_id: asNumber(row.workspace_id),
      title: asString(row.title),
      description: asString(row.description),
      status: asString(row.status, "Planning"),
      progress: asNumber(row.progress),
      start_date: row.start_date ? asString(row.start_date) : null,
      due_date: row.due_date ? asString(row.due_date) : null,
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
  const startCol = await pickCol("projects", ["start_date", "startDate"]);
  const dueCol = await pickCol("projects", ["due_date", "dueDate", "deadline"]);
  const progressCol = await pickCol("projects", ["progress"]);
  return {
    project_id: asNumber(row.project_id),
    workspace_id: asNumber(row.workspace_id),
    title: asString(row.title),
    description: asString(row.description),
    status: asString(row.status, "Planning"),
    progress: progressCol ? asNumber(row[progressCol] ?? 0) : 0,
    start_date: startCol && row[startCol] ? asString(row[startCol]) : null,
    due_date: dueCol && row[dueCol] ? asString(row[dueCol]) : null,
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
        status: input.status ?? "Planning",
        start_date: input.start_date ?? null,
        due_date: input.due_date ?? null,
        created_by: userId,
      },
      conn
    );
    await insertRow(
      "project_members",
      {
        project_id: id,
        user_id: userId,
        project_role: "owner",
      },
      conn
    );
    for (const memberId of memberIds) {
      if (memberId === userId) continue;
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
  const title = await titleCol();
  const sets: string[] = [];
  const params: SqlParams = [];
  if (typeof patch.title === "string") {
    sets.push(`\`${title}\` = ?`);
    params.push(patch.title);
  }
  for (const key of ["description", "status", "progress", "start_date", "due_date"]) {
    if (patch[key] !== undefined) {
      sets.push(`\`${key}\` = ?`);
      params.push(patch[key] as SqlParam);
    }
  }
  if (sets.length) {
    params.push(projectId);
    await getPool().execute(
      `UPDATE projects SET ${sets.join(", ")} WHERE project_id = ?`,
      params
    );
  }
  return getProjectForUser(projectId, userId);
}

export async function deleteProject(projectId: number, userId: number) {
  await assertProjectAccess(projectId, userId);
  await getPool().execute(`DELETE FROM projects WHERE project_id = ?`, [
    projectId,
  ]);
}

export async function addProjectMember(
  projectId: number,
  currentUserId: number,
  memberUserId: number
): Promise<ProjectMemberRecord> {
  const row = await getProjectRow(projectId);
  await assertCanManageWorkspace(asNumber(row.workspace_id), currentUserId);
  await assertUserExists(memberUserId);
  if (!(await isWorkspaceMember(asNumber(row.workspace_id), memberUserId))) {
    throw new HttpError(400, "User is not a member of this workspace");
  }
  if (memberUserId === currentUserId) {
    throw new HttpError(409, "You are already a member");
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
  await assertCanManageWorkspace(asNumber(row.workspace_id), currentUserId);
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
