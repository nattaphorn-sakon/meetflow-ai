"use client";

import { useLivePerson } from "@/app/hooks/useLivePerson";

export function LivePersonLabel({
  userId,
  name,
  email,
  className,
}: {
  userId?: number | string | null;
  name?: string | null;
  email?: string | null;
  className?: string;
}) {
  const live = useLivePerson({ userId, name, email });
  return <span className={className}>{live.name}</span>;
}
