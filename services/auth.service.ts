import { HttpError } from "@/lib/http";
import { findUserByEmail, type SessionUser } from "@/lib/auth-server";
import { verifyPassword } from "@/lib/password";
import { createUser } from "@/services/user.service";

export async function registerUser(input: {
  full_name: string;
  email: string;
  password: string;
}) {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new HttpError(409, "This email is already registered");
  }
  await createUser(input);
  return { message: "Account created successfully. Please sign in." };
}

export async function authenticateUser(input: {
  email: string;
  password: string;
}): Promise<SessionUser & { password_hash: string }> {
  const user = await findUserByEmail(input.email);
  if (!user) {
    throw new HttpError(401, "Invalid email or password");
  }
  if (user.status.toLowerCase() !== "active") {
    throw new HttpError(403, "Your account is inactive");
  }
  const matches = await verifyPassword(input.password, user.password_hash);
  if (!matches) {
    throw new HttpError(401, "Invalid email or password");
  }
  return user;
}
