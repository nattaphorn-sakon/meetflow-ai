import type { RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { findUserByEmail, type SessionUser } from "@/lib/auth-server";
import { inspectPasswordFormat, verifyPassword } from "@/lib/password";
import { normalizeEmail } from "@/lib/email";
import { createUser } from "@/services/user.service";
import { getSystemSettings } from "@/services/system-settings.service";

type LoginAttempt = { count: number; lockedUntil: number | null };
const loginAttempts = new Map<string, LoginAttempt>();

function assertNotLocked(email: string) {
  const row = loginAttempts.get(email);
  if (row?.lockedUntil && row.lockedUntil > Date.now()) {
    throw loginError(
      429,
      "PASSWORD_MISMATCH",
      "Too many login attempts. Try again later."
    );
  }
  if (row?.lockedUntil && row.lockedUntil <= Date.now()) {
    loginAttempts.delete(email);
  }
}

function recordFailedLogin(email: string, maxAttempts: number) {
  const row = loginAttempts.get(email) ?? { count: 0, lockedUntil: null };
  row.count += 1;
  if (row.count >= maxAttempts) {
    row.lockedUntil = Date.now() + 15 * 60 * 1000;
  }
  loginAttempts.set(email, row);
}

export type AuthErrorCode =
  | "USER_NOT_FOUND"
  | "PASSWORD_MISMATCH"
  | "DATABASE_ERROR"
  | "ACCOUNT_DISABLED";

const GENERIC_LOGIN_MESSAGE = "Invalid email or password";

function loginError(status: number, code: AuthErrorCode, message = GENERIC_LOGIN_MESSAGE) {
  return new HttpError(status, message, code);
}

async function logDatabaseTarget() {
  try {
    const [rows] = await getPool().query<RowDataPacket[]>(
      "SELECT DATABASE() AS db_name, @@port AS db_port"
    );
    console.log("[AUTH] database name:", String(rows[0]?.db_name || process.env.DB_NAME || ""));
    console.log("[AUTH] database port:", Number(rows[0]?.db_port || process.env.DB_PORT || 0));
  } catch {
    console.log("[AUTH] database name:", process.env.DB_NAME || "unknown");
    console.log("[AUTH] database port:", Number(process.env.DB_PORT || 0) || "unknown");
  }
}

export async function registerUser(input: {
  full_name: string;
  email: string;
  password: string;
}) {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new HttpError(409, "This email is already registered");
  }
  await createUser({
    ...input,
    email: normalizeEmail(input.email),
  });
  return { message: "Account created successfully. Please sign in." };
}

export async function authenticateUser(input: {
  email: string;
  password: string;
}): Promise<SessionUser & { password_hash: string }> {
  await logDatabaseTarget();
  let settings;
  try {
    settings = await getSystemSettings();
  } catch (error) {
    console.error("[AUTH] system settings lookup failed");
    console.error(error);
    throw loginError(500, "DATABASE_ERROR", "Unable to connect to server");
  }
  const email = normalizeEmail(input.email);
  assertNotLocked(email);

  let user: (SessionUser & { password_hash: string }) | null = null;
  try {
    user = await findUserByEmail(input.email);
  } catch (error) {
    console.error("[AUTH] database lookup failed");
    console.error(error);
    throw loginError(500, "DATABASE_ERROR", "Unable to connect to server");
  }

  console.log("[AUTH] email found:", Boolean(user), "email:", email);
  if (!user) {
    recordFailedLogin(email, settings.maxLoginAttempts);
    throw loginError(401, "USER_NOT_FOUND");
  }

  const format = inspectPasswordFormat(user.password_hash);
  console.log("[AUTH] stored password format:", format);

  if (user.status.trim().toLowerCase() !== "active") {
    throw loginError(403, "ACCOUNT_DISABLED", "Your account is inactive");
  }

  let matches = false;
  try {
    matches = await verifyPassword(input.password, user.password_hash);
  } catch (error) {
    console.error("[AUTH] password verify failed");
    console.error(error);
    throw loginError(500, "DATABASE_ERROR", "Unable to connect to server");
  }

  console.log("[AUTH] password match:", matches);
  if (!matches) {
    recordFailedLogin(email, settings.maxLoginAttempts);
    throw loginError(401, "PASSWORD_MISMATCH");
  }

  loginAttempts.delete(email);
  if (
    settings.maintenanceMode &&
    user.role.trim().toLowerCase() !== "admin"
  ) {
    throw loginError(403, "ACCOUNT_DISABLED", "The system is under maintenance");
  }
  return user;
}
