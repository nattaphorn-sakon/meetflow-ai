export const MEETING_ACCESS = `(
  m.created_by = ?
  OR EXISTS (
    SELECT 1 FROM meeting_participants mp
    WHERE mp.meeting_id = m.meeting_id AND mp.user_id = ?
  )
  OR EXISTS (
    SELECT 1 FROM project_members pm
    WHERE pm.project_id = m.project_id AND pm.user_id = ?
  )
  OR EXISTS (
    SELECT 1 FROM projects p
    JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
    WHERE p.project_id = m.project_id AND wm.user_id = ?
  )
)`;

export const PROJECT_ACCESS = `(
  EXISTS (
    SELECT 1 FROM project_members pm
    WHERE pm.project_id = p.project_id AND pm.user_id = ?
  )
  OR EXISTS (
    SELECT 1 FROM workspace_members wm
    WHERE wm.workspace_id = p.workspace_id AND wm.user_id = ?
  )
)`;

export const TASK_ACCESS = `(
  t.assigned_to = ?
  OR t.created_by = ?
  OR EXISTS (
    SELECT 1 FROM project_members pm
    WHERE pm.project_id = t.project_id AND pm.user_id = ?
  )
  OR EXISTS (
    SELECT 1 FROM projects p
    JOIN workspace_members wm ON wm.workspace_id = p.workspace_id
    WHERE p.project_id = t.project_id AND wm.user_id = ?
  )
)`;

export function accessParams(userId: number, times: number): number[] {
  return Array.from({ length: times }, () => userId);
}
