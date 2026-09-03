export function meetingPresenceId(value: unknown): string {
  if (value == null || value === "") return "";
  const id = Number(String(value).trim());
  if (!Number.isInteger(id) || id <= 0) return "";
  return String(id);
}

export function parsePresenceSnapshot(payload: unknown): Record<string, number> {
  if (!payload || typeof payload !== "object") return {};
  const record = payload as Record<string, unknown>;
  const raw =
    record.meetings && typeof record.meetings === "object" && !Array.isArray(record.meetings)
      ? (record.meetings as Record<string, unknown>)
      : record;
  const next: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key === "meetings" || key === "meetingId" || key === "activeParticipantCount") {
      continue;
    }
    const meetingId = meetingPresenceId(key);
    const count = Number(value);
    if (!meetingId || !Number.isFinite(count)) continue;
    next[meetingId] = Math.max(0, count);
  }
  return next;
}
