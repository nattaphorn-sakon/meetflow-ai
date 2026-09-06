import { NextResponse } from "next/server";

export type ApiSuccess<T> = {
  success: true;
  data: T;
};

export type ApiError = {
  success: false;
  message: string;
  code?: string;
};

export function jsonSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data } satisfies ApiSuccess<T>, {
    status,
  });
}

export function jsonError(message: string, status: number, code?: string) {
  return NextResponse.json(
    {
      success: false,
      message,
      ...(code ? { code } : {}),
    } satisfies ApiError,
    {
      status,
    }
  );
}

export function serverError(error: unknown) {
  console.error(error);
  return jsonError("Unable to connect to server", 500, "DATABASE_ERROR");
}

export function isDuplicateError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "ER_DUP_ENTRY"
  );
}
