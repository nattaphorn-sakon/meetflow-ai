import { signInternalEmitToken } from "@/lib/signaling-token";

function signalingInternalUrl() {
  const configured = (
    process.env.SIGNALING_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_SIGNALING_URL ||
    ""
  ).trim().replace(/\/$/, "");
  if (configured) return configured;
  return "http://127.0.0.1:3002";
}

export async function emitToUser(
  userId: number,
  event: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (!Number.isInteger(userId) || userId <= 0) return;
  try {
    const token = signInternalEmitToken();
    await fetch(`${signalingInternalUrl()}/internal/emit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userId, event, payload }),
    });
  } catch {
    // Signaling may be down; persisted notifications still apply.
  }
}

export async function emitToMeetingRoom(
  meetingId: number | string,
  event: string,
  payload: Record<string, unknown>
): Promise<void> {
  const roomId = String(Number(meetingId));
  if (!roomId || roomId === "NaN" || Number(roomId) <= 0) return;
  try {
    const token = signInternalEmitToken();
    await fetch(`${signalingInternalUrl()}/internal/meeting-emit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ meetingId: roomId, event, payload }),
    });
  } catch {
    // Signaling may be down; HTTP refetch remains the source of truth.
  }
}
