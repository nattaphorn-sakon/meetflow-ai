export const TASK_STATUS_DB = ["todo", "in_progress", "done"] as const;
export type TaskStatusDb = (typeof TASK_STATUS_DB)[number];

export const TASK_STATUS_UI = ["To Do", "In Progress", "Done"] as const;
export type TaskStatusUi = (typeof TASK_STATUS_UI)[number];

function statusKey(status: string): string {
  return status.toLowerCase().replace(/[\s_-]+/g, "");
}

export function mapTaskStatusToDb(
  status?: string | null
): TaskStatusDb | undefined {
  if (!status) return undefined;
  const value = statusKey(status);
  if (value === "todo") return "todo";
  if (value === "inprogress") return "in_progress";
  if (value === "done" || value === "completed" || value === "complete") {
    return "done";
  }
  return undefined;
}

export function mapTaskStatusToUi(status?: string | null): TaskStatusUi {
  const db = mapTaskStatusToDb(status);
  if (db === "in_progress") return "In Progress";
  if (db === "done") return "Done";
  return "To Do";
}

export function taskStatusSolidClass(status?: string | null): string {
  const ui = mapTaskStatusToUi(status);
  if (ui === "Done") return "bg-emerald-500 text-white";
  if (ui === "In Progress") return "bg-blue-500 text-white";
  return "bg-slate-500 text-white";
}

export const TASK_PRIORITY_UI = ["High", "Medium", "Low"] as const;
export type TaskPriorityUi = (typeof TASK_PRIORITY_UI)[number];
export const TASK_PRIORITY_DB = ["high", "medium", "low"] as const;
export type TaskPriorityDb = (typeof TASK_PRIORITY_DB)[number];

export function mapTaskPriorityToUi(value?: string | null): TaskPriorityUi {
  const key = (value ?? "").trim().toLowerCase();
  if (key === "high") return "High";
  if (key === "low") return "Low";
  return "Medium";
}

export function mapTaskPriorityToDb(value?: string | null): TaskPriorityDb {
  const ui = mapTaskPriorityToUi(value);
  if (ui === "High") return "high";
  if (ui === "Low") return "low";
  return "medium";
}

export function taskPriorityTextClass(priority?: string | null): string {
  const ui = mapTaskPriorityToUi(priority);
  if (ui === "High") return "text-red-500";
  if (ui === "Low") return "text-emerald-500";
  return "text-amber-500";
}
