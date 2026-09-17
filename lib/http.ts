import { z } from "zod";

import { jsonError, serverError, isDuplicateError } from "@/lib/api-response";
import { getSessionUser, type SessionUser } from "@/lib/auth-server";
import type { NextResponse } from "next/server";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message);
  }
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new HttpError(401, "Unauthenticated");
  }
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireAuth();
  if (user.role.trim().toLowerCase() !== "admin") {
    throw new HttpError(403, "Admin access required");
  }
  return user;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Invalid request body.");
  }
}

export function parseOptionalPositiveInt(value: string | null | undefined): number | undefined {
  if (!value) return undefined;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return undefined;
  return id;
}

export function parseIdParam(value: string, label = "id"): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, `Invalid ${label}.`);
  }
  return id;
}

function friendlyValidationMessage(issue: {
  path: PropertyKey[];
  message: string;
  code?: string;
}): string {
  const path = issue.path.map(String).join(".");
  const raw = issue.message || "Invalid request.";
  const isNumberBound =
    /too small|expected number to be|too big|expected number/i.test(raw);

  if (isNumberBound) {
    if (path === "workspace_id") return "Please select a workspace.";
    if (path === "project_id") return "Please select a project.";
    if (path === "member_ids" || path.startsWith("member_ids.")) {
      return "Selected member is invalid.";
    }
    if (path === "user_id" || path.endsWith("user_id")) {
      return "Selected member is invalid.";
    }
    return "Unable to complete this request.";
  }

  if (/invalid_type|expected number/i.test(raw) && path === "workspace_id") {
    return "Please select a workspace.";
  }

  return raw;
}

export function parseBody<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    console.error("[validation]", {
      path: issue?.path,
      code: issue?.code,
    });
    throw new HttpError(
      400,
      issue ? friendlyValidationMessage(issue) : "Invalid request."
    );
  }
  return result.data;
}

export async function routeHandler(
  fn: () => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof HttpError) {
      return jsonError(error.message, error.status, error.code);
    }
    if (isDuplicateError(error)) {
      return jsonError("Duplicate record", 409);
    }
    return serverError(error);
  }
}
