import { createHash, randomBytes } from "crypto";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { HttpError } from "@/lib/http";
import { findUserByEmail } from "@/lib/auth-server";
import { hashPassword } from "@/lib/password";
import { getSystemSettings } from "@/services/system-settings.service";

const RESET_MINUTES = 60;

const recentRequests = new Map<string, number[]>();

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function assertNotRateLimited(email: string) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const recent = (recentRequests.get(email) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= 20) {
    throw new HttpError(429, "Too many reset requests. Try again later.");
  }
  recent.push(now);
  recentRequests.set(email, recent);
}

async function ensurePasswordResetTable() {
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      password_reset_id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      token_hash CHAR(64) NOT NULL,
      expires_at DATETIME NOT NULL,
      used_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_token_hash (token_hash),
      INDEX idx_user_id (user_id)
    )
  `);
}

export async function requestPasswordReset(rawEmail: string) {
  if (!isValidEmail(rawEmail)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  const email = normalizeEmail(rawEmail);
  assertNotRateLimited(email);
  await ensurePasswordResetTable();

  const user = await findUserByEmail(email);
  if (!user || user.status.trim().toLowerCase() !== "active") {
    return { resetUrl: null as string | null };
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  await getPool().execute(
    `UPDATE password_reset_tokens
     SET used_at = NOW()
     WHERE user_id = ? AND used_at IS NULL`,
    [user.user_id]
  );
  await getPool().execute(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
    [user.user_id, tokenHash, RESET_MINUTES]
  );

  const resetUrl = `/reset-password?token=${token}`;
  console.info(`[password-reset] demo link for ${user.email}: ${resetUrl}`);
  return { resetUrl };
}

export async function resetPasswordWithToken(token: string, newPassword: string) {
  const rawToken = token.trim();
  if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
    throw new HttpError(400, "This reset link is invalid or has expired.");
  }
  const settings = await getSystemSettings();
  if (newPassword.length < settings.passwordMinLength) {
    throw new HttpError(
      400,
      `Password must be at least ${settings.passwordMinLength} characters.`
    );
  }

  await ensurePasswordResetTable();
  const tokenHash = hashToken(rawToken);
  const passwordHash = await hashPassword(newPassword);
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT password_reset_id, user_id
       FROM password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
       LIMIT 1
       FOR UPDATE`,
      [tokenHash]
    );
    const row = rows[0];
    if (!row) {
      throw new HttpError(400, "This reset link is invalid or has expired.");
    }
    const resetId = Number(row.password_reset_id);
    const userId = Number(row.user_id);
    await connection.execute<ResultSetHeader>(
      `UPDATE users SET password_hash = ? WHERE user_id = ?`,
      [passwordHash, userId]
    );
    await connection.execute<ResultSetHeader>(
      `UPDATE password_reset_tokens SET used_at = NOW() WHERE password_reset_id = ?`,
      [resetId]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
