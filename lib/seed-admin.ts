import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";
import { normalizeEmail } from "@/lib/email";
import { hashPassword } from "@/lib/password";
import { ensureUsersProfileColumns } from "@/lib/schema";

export const DEFAULT_ADMIN_EMAIL = "admin@meetflow.ai";
export const DEFAULT_ADMIN_PASSWORD = "Admin1234";
export const DEFAULT_ADMIN_NAME = "MeetFlow Admin";

let seeded: Promise<void> | null = null;

export function ensureDefaultAdmin(): Promise<void> {
  if (!seeded) {
    seeded = seedDefaultAdmin().catch((error) => {
      seeded = null;
      throw error;
    });
  }
  return seeded;
}

async function seedDefaultAdmin(): Promise<void> {
  await ensureUsersProfileColumns();

  const email = normalizeEmail(process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL);
  const fullName = (process.env.ADMIN_NAME || DEFAULT_ADMIN_NAME).trim();
  const password = process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;

  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id, role FROM users WHERE LOWER(TRIM(email)) = ? LIMIT 1`,
    [email]
  );
  const existing = rows[0];
  if (existing) {
    if (String(existing.role) !== "admin") {
      await getPool().execute(
        `UPDATE users SET role = 'admin' WHERE user_id = ?`,
        [existing.user_id]
      );
      console.log("[AUTH] promoted default admin:", email);
    }
    return;
  }

  const passwordHash = await hashPassword(password);
  await getPool().execute<ResultSetHeader>(
    `INSERT INTO users (full_name, email, password_hash, role, status)
     VALUES (?, ?, ?, 'admin', 'active')`,
    [fullName, email, passwordHash]
  );
  console.log("[AUTH] created default admin:", email);
}
