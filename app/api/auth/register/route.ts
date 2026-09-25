import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { pool } from "@/lib/db";
import { jsonError } from "@/lib/api-response";
import { parseBody, readJson, HttpError } from "@/lib/http";
import { registerSchema } from "@/lib/validation";
import { isDuplicateError } from "@/lib/api-response";
import { hashPassword } from "@/lib/password";
import { normalizeEmail } from "@/lib/email";
import { getSystemSettings } from "@/services/system-settings.service";

export async function POST(request: Request) {
  try {
    const body = parseBody(registerSchema, await readJson(request));
    const full_name = body.full_name.trim();
    const email = normalizeEmail(body.email);
    const password = body.password;
    const settings = await getSystemSettings();

    if (!settings.allowRegistration) {
      return jsonError("New registrations are currently disabled.", 403);
    }

    if (!full_name || !email || !password) {
      return jsonError("All fields are required.", 400);
    }

    if (password.length < settings.passwordMinLength) {
      return jsonError(
        `Password must be at least ${settings.passwordMinLength} characters.`,
        400
      );
    }

    const [existing] = await pool.execute<RowDataPacket[]>(
      `SELECT user_id FROM users WHERE LOWER(TRIM(email)) = ? LIMIT 1`,
      [email]
    );
    if (existing[0]) {
      return jsonError("This email is already registered", 409);
    }

    const passwordHash = await hashPassword(password);

    const [insertResult] = await pool.execute<ResultSetHeader>(
      `INSERT INTO users (full_name, email, password_hash, role, status)
       VALUES (?, ?, ?, 'user', 'active')`,
      [full_name, email, passwordHash]
    );

    if (!insertResult.insertId || insertResult.affectedRows !== 1) {
      console.error("[AUTH] register insert did not persist", {
        email,
        affectedRows: insertResult.affectedRows,
        insertId: insertResult.insertId,
      });
      return jsonError("Unable to create account", 500);
    }

    const [createdRows] = await pool.execute<RowDataPacket[]>(
      `SELECT user_id FROM users WHERE user_id = ? AND LOWER(TRIM(email)) = ? LIMIT 1`,
      [insertResult.insertId, email]
    );
    if (!createdRows[0]) {
      console.error("[AUTH] register insert missing on read-back", {
        email,
        insertId: insertResult.insertId,
      });
      return jsonError("Unable to create account", 500);
    }

    console.info("[AUTH] register ok", {
      userId: Number(createdRows[0].user_id),
      email,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Account created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof HttpError) {
      return jsonError(error.message, error.status, error.code);
    }
    if (isDuplicateError(error)) {
      return jsonError("This email is already registered", 409);
    }
    console.error("Register API error:", error);
    return jsonError("Unable to create account", 500);
  }
}
