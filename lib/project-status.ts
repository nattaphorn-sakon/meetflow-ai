export const PROJECT_STATUS_UI = [
  "Planning",
  "In Progress",
  "At Risk",
  "Completed",
] as const;

export type ProjectStatusUi = (typeof PROJECT_STATUS_UI)[number];

function statusKey(status: string): string {
  return status.toLowerCase().replace(/[\s-]+/g, "_");
}

export function mapProjectStatusToDb(status?: string | null): string | undefined {
  if (!status) return undefined;
  const value = statusKey(status);
  if (value === "planning") return "planning";
  if (value === "in_progress" || value === "inprogress") return "in_progress";
  if (value === "completed" || value === "complete" || value === "done") {
    return "completed";
  }
  if (
    value === "at_risk" ||
    value === "atrisk" ||
    value === "on_hold" ||
    value === "onhold"
  ) {
    return "on_hold";
  }
  return undefined;
}

export function mapProjectStatusToUi(status?: string | null): ProjectStatusUi {
  const db = mapProjectStatusToDb(status);
  if (db === "in_progress") return "In Progress";
  if (db === "on_hold") return "At Risk";
  if (db === "completed") return "Completed";
  return "Planning";
}
