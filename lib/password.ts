import { compare as bcryptCompare, hash as bcryptHash } from "bcryptjs";
import { timingSafeEqual } from "crypto";

const ROUNDS = 10;

export type StoredPasswordFormat = "hashed" | "plain" | "unknown";

export function inspectPasswordFormat(stored: string): StoredPasswordFormat {
  const value = stored.trim();
  if (
    value.startsWith("$2a$") ||
    value.startsWith("$2b$") ||
    value.startsWith("$2y$")
  ) {
    return "hashed";
  }
  if (value && !value.startsWith("$") && value.length <= 72) {
    return "plain";
  }
  return "unknown";
}

export async function hashPassword(plain: string): Promise<string> {
  return bcryptHash(plain, ROUNDS);
}

function plainTextMatches(plain: string, stored: string): boolean {
  const left = Buffer.from(plain);
  const right = Buffer.from(stored);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function verifyPassword(
  plain: string,
  storedPassword: string
): Promise<boolean> {
  const passwordHash = storedPassword.trim();
  const format = inspectPasswordFormat(passwordHash);
  if (format === "hashed") {
    try {
      return await bcryptCompare(plain, passwordHash);
    } catch {
      return false;
    }
  }
  if (format === "plain") {
    return plainTextMatches(plain, passwordHash);
  }
  return false;
}
