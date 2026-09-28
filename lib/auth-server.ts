import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { ensureUsersProfileColumns } from "@/lib/schema";
import { normalizeEmail } from "@/lib/email";
import { ensureDefaultAdmin } from "@/lib/seed-admin";
import { resolveIanaTimeZone } from "@/app/lib/timezone";

export const AUTH_COOKIE = "meetflow_token";

export type SessionUser = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  job_title: string | null;
  timezone: string;
  role: string;
  status: string;
};

type TokenPayload = {
  user_id: number;
  email: string;
  full_name: string;
  role: string;
};

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Missing JWT_SECRET in .env.local");
  }
  return secret;
}

export function signAuthToken(
  user: Pick<SessionUser, "user_id" | "email" | "full_name" | "role">,
  remember: boolean,
  sessionHours = 12
): string {
  const hours = Number.isFinite(sessionHours) && sessionHours > 0 ? sessionHours : 12;
  return jwt.sign(
    {
      user_id: user.user_id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
    } satisfies TokenPayload,
    jwtSecret(),
    { expiresIn: remember ? "30d" : `${Math.round(hours)}h` }
  );
}

export function verifyAuthToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, jwtSecret());
    if (!decoded || typeof decoded !== "object") return null;
    const payload = decoded as Partial<TokenPayload>;
    if (
      typeof payload.user_id !== "number" ||
      typeof payload.email !== "string" ||
      typeof payload.full_name !== "string"
    ) {
      return null;
    }
    return {
      user_id: payload.user_id,
      email: payload.email,
      full_name: payload.full_name,
      role: typeof payload.role === "string" ? payload.role : "user",
    };
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string, remember: boolean) {
  const store = await cookies();
  store.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    ...(remember ? { maxAge: 60 * 60 * 24 * 30 } : {}),
  });
}

export async function clearAuthCookie() {
  const store = await cookies();
  store.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

export async function getTokenFromCookies(): Promise<string | null> {
  const store = await cookies();
  return store.get(AUTH_COOKIE)?.value ?? null;
}

export async function findUserByEmail(rawEmail: string): Promise<
  | (SessionUser & { password_hash: string })
  | null
> {
  await ensureUsersProfileColumns();
  try {
    await ensureDefaultAdmin();
  } catch (error) {
    console.error("[AUTH] default admin seed failed", error);
  }
  const email = normalizeEmail(rawEmail);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id, full_name, email, password_hash, profile_image, job_title, timezone, role, status
     FROM users
     WHERE LOWER(TRIM(email)) = ?
     LIMIT 1`,
    [email]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...mapUserRow(row),
    password_hash: String(row.password_hash ?? ""),
  };
}

function mapUserRow(row: RowDataPacket): SessionUser {
  return {
    user_id: Number(row.user_id),
    full_name: String(row.full_name ?? ""),
    email: String(row.email ?? ""),
    profile_image: row.profile_image ? String(row.profile_image) : null,
    job_title: row.job_title ? String(row.job_title) : null,
    timezone: resolveIanaTimeZone(row.timezone),
    role: String(row.role ?? "user"),
    status: String(row.status ?? "active"),
  };
}

export async function findUserById(userId: number): Promise<SessionUser | null> {
  await ensureUsersProfileColumns();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id, full_name, email, profile_image, job_title, timezone, role, status
     FROM users
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );
  const row = rows[0];
  if (!row) return null;
  return mapUserRow(row);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await getTokenFromCookies();
  if (!token) return null;
  const payload = verifyAuthToken(token);
  if (!payload) return null;
  const user = await findUserById(payload.user_id);
  if (!user) return null;
  if (user.status.toLowerCase() !== "active") return null;
  return user;
}

export function toPublicUser(user: SessionUser) {
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    profile_image: user.profile_image,
    job_title: user.job_title,
    timezone: resolveIanaTimeZone(user.timezone),
    role: user.role,
  };
}
