import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { asNumber, asString, pickCol } from "@/lib/schema";

export async function searchAccessible(
  userId: number,
  query: string,
  workspaceId?: number
) {
  const like = `%${query.replace(/[%_\\]/g, "")}%`;
  const titleCol =
    (await pickCol("projects", ["title", "project_name", "name"])) ??
    "project_name";
  const scoped = workspaceId && workspaceId > 0;

  if (scoped) {
    const [projects] = await getPool().execute<RowDataPacket[]>(
      `SELECT DISTINCT p.project_id, p.\`${titleCol}\` AS title
       FROM projects p
       WHERE p.workspace_id = ?
         AND (p.\`${titleCol}\` LIKE ? OR p.description LIKE ?)
       LIMIT 20`,
      [workspaceId, like, like]
    );
    const [meetings] = await getPool().execute<RowDataPacket[]>(
      `SELECT DISTINCT m.meeting_id, m.title
       FROM meetings m
       INNER JOIN projects pw ON pw.project_id = m.project_id
       WHERE pw.workspace_id = ?
         AND m.title LIKE ?
       LIMIT 20`,
      [workspaceId, like]
    );
    const [tasks] = await getPool().execute<RowDataPacket[]>(
      `SELECT DISTINCT t.task_id, t.title
       FROM tasks t
       INNER JOIN projects pw ON pw.project_id = t.project_id
       WHERE pw.workspace_id = ?
         AND t.title LIKE ?
       LIMIT 20`,
      [workspaceId, like]
    );
    return mapHits(projects, meetings, tasks);
  }

  const [projects] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT p.project_id, p.\`${titleCol}\` AS title
     FROM projects p
     LEFT JOIN project_members pm ON pm.project_id = p.project_id
     LEFT JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
     WHERE (pm.user_id = ? OR wm.user_id = ?)
       AND (p.\`${titleCol}\` LIKE ? OR p.description LIKE ?)
     LIMIT 20`,
    [userId, userId, like, like]
  );
  const [meetings] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT m.meeting_id, m.title
     FROM meetings m
     LEFT JOIN meeting_participants mp ON mp.meeting_id = m.meeting_id
     LEFT JOIN project_members pm ON pm.project_id = m.project_id
     WHERE (mp.user_id = ? OR pm.user_id = ? OR m.created_by = ?)
       AND m.title LIKE ?
     LIMIT 20`,
    [userId, userId, userId, like]
  );
  const [tasks] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT t.task_id, t.title
     FROM tasks t
     LEFT JOIN project_members pm ON pm.project_id = t.project_id
     WHERE (t.assigned_to = ? OR t.created_by = ? OR pm.user_id = ?)
       AND t.title LIKE ?
     LIMIT 20`,
    [userId, userId, userId, like]
  );
  return mapHits(projects, meetings, tasks);
}

function mapHits(
  projects: RowDataPacket[],
  meetings: RowDataPacket[],
  tasks: RowDataPacket[]
) {
  return {
    projects: projects.map((row) => ({
      type: "project",
      id: asNumber(row.project_id),
      title: asString(row.title),
    })),
    meetings: meetings.map((row) => ({
      type: "meeting",
      id: asNumber(row.meeting_id),
      title: asString(row.title),
    })),
    tasks: tasks.map((row) => ({
      type: "task",
      id: asNumber(row.task_id),
      title: asString(row.title),
    })),
  };
}
