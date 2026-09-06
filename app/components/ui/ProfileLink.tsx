"use client";

import type { KeyboardEvent, MouseEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/app/context/AuthContext";
import { memberProfileHref } from "@/app/lib/profile-href";
import { toUserId } from "@/lib/user-id";

type ProfileLinkProps = {
  userId?: number | string | null;
  className?: string;
  children: ReactNode;
};

export default function ProfileLink({
  userId,
  className,
  children,
}: ProfileLinkProps) {
  const router = useRouter();
  const { user } = useAuth();
  const id = toUserId(userId);
  if (!id) return <>{children}</>;
  const href = memberProfileHref(id, user?.userId);

  function go(event: MouseEvent | KeyboardEvent) {
    event.preventDefault();
    event.stopPropagation();
    router.push(href);
  }

  return (
    <span
      role="link"
      tabIndex={0}
      className={`cursor-pointer ${className ?? ""}`}
      onClick={go}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") go(event);
      }}
    >
      {children}
    </span>
  );
}
