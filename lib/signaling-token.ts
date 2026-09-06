import jwt from "jsonwebtoken";

export const SIGNALING_PURPOSE = "meeting-signal";
export const USER_REALTIME_PURPOSE = "user-realtime";
export const INTERNAL_EMIT_PURPOSE = "internal-emit";

export type SignalingPayload = {
  purpose: typeof SIGNALING_PURPOSE;
  meeting_id: number;
  user_id: number;
  full_name: string;
  email?: string;
  profile_image: string | null;
};

export type UserRealtimePayload = {
  purpose: typeof USER_REALTIME_PURPOSE;
  user_id: number;
};

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Missing JWT_SECRET");
  }
  return secret;
}

export function signSignalingToken(payload: Omit<SignalingPayload, "purpose">): string {
  return jwt.sign(
    { ...payload, purpose: SIGNALING_PURPOSE } satisfies SignalingPayload,
    jwtSecret(),
    { expiresIn: "4h" }
  );
}

export function signUserRealtimeToken(userId: number): string {
  return jwt.sign(
    { purpose: USER_REALTIME_PURPOSE, user_id: userId } satisfies UserRealtimePayload,
    jwtSecret(),
    { expiresIn: "12h" }
  );
}

export function signInternalEmitToken(): string {
  return jwt.sign({ purpose: INTERNAL_EMIT_PURPOSE }, jwtSecret(), {
    expiresIn: "30s",
  });
}

export function verifyUserRealtimeToken(token: string): UserRealtimePayload | null {
  try {
    const decoded = jwt.verify(token, jwtSecret());
    if (!decoded || typeof decoded !== "object") return null;
    const value = decoded as Partial<UserRealtimePayload>;
    if (value.purpose !== USER_REALTIME_PURPOSE) return null;
    const userId = Number(value.user_id);
    if (!Number.isInteger(userId) || userId <= 0) return null;
    return { purpose: USER_REALTIME_PURPOSE, user_id: userId };
  } catch {
    return null;
  }
}

export function verifyInternalEmitToken(token: string): boolean {
  try {
    const decoded = jwt.verify(token, jwtSecret());
    return Boolean(
      decoded &&
        typeof decoded === "object" &&
        (decoded as { purpose?: string }).purpose === INTERNAL_EMIT_PURPOSE
    );
  } catch {
    return false;
  }
}

export function verifyInternalMeetingChatToken(
  token: string
): { meeting_id: number; user_id: number } | null {
  try {
    const decoded = jwt.verify(token, jwtSecret());
    if (!decoded || typeof decoded !== "object") return null;
    const value = decoded as {
      purpose?: string;
      meeting_id?: unknown;
      user_id?: unknown;
    };
    if (value.purpose !== INTERNAL_EMIT_PURPOSE) return null;
    const meetingId = Number(value.meeting_id);
    const userId = Number(value.user_id);
    if (!Number.isInteger(meetingId) || meetingId <= 0) return null;
    if (!Number.isInteger(userId) || userId <= 0) return null;
    return { meeting_id: meetingId, user_id: userId };
  } catch {
    return null;
  }
}

export function verifySignalingToken(token: string): SignalingPayload | null {
  try {
    const decoded = jwt.verify(token, jwtSecret());
    if (!decoded || typeof decoded !== "object") return null;
    const value = decoded as Partial<SignalingPayload>;
    if (
      value.purpose !== SIGNALING_PURPOSE ||
      (typeof value.meeting_id !== "number" && typeof value.meeting_id !== "string") ||
      (typeof value.user_id !== "number" && typeof value.user_id !== "string") ||
      typeof value.full_name !== "string"
    ) {
      return null;
    }
    return {
      purpose: SIGNALING_PURPOSE,
      meeting_id: Number(value.meeting_id),
      user_id: Number(value.user_id),
      full_name: value.full_name,
      email: typeof value.email === "string" ? value.email : "",
      profile_image: value.profile_image ?? null,
    };
  } catch {
    return null;
  }
}
