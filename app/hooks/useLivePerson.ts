"use client";

import { useAuthOptional } from "@/app/context/AuthContext";

export function useLivePerson(input: {
  userId?: number | string | null;
  name?: string | null;
  email?: string | null;
  profileImage?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}) {
  const auth = useAuthOptional();
  const user = auth?.user ?? null;
  const isSelf =
    Boolean(user) &&
    input.userId != null &&
    input.userId !== "" &&
    String(user?.userId) === String(input.userId);

  if (isSelf && user) {
    return {
      name: `${user.firstName} ${user.lastName}`.trim() || user.fullName || user.email,
      email: user.email,
      profileImage: user.profileImage ?? null,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }

  return {
    name: (input.name ?? `${input.firstName ?? ""} ${input.lastName ?? ""}`.trim()).trim(),
    email: input.email ?? "",
    profileImage: input.profileImage ?? null,
    firstName: input.firstName ?? "",
    lastName: input.lastName ?? "",
  };
}
