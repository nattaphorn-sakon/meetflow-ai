"use client";

import { useEffect, useState } from "react";

import { getWorkspaceColor, getWorkspaceInitials } from "@/app/lib/avatar";

type WorkspaceAvatarProps = {
  workspaceId?: number | string | null;
  workspaceName: string;
  imageUrl?: string | null;
  className?: string;
  alt?: string;
};

export default function WorkspaceAvatar({
  workspaceId,
  workspaceName,
  imageUrl,
  className = "",
  alt = "",
}: WorkspaceAvatarProps) {
  const image = (imageUrl ?? "").trim();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image]);

  const label = getWorkspaceInitials(workspaceName);
  const color = getWorkspaceColor(workspaceId, workspaceName);
  const showImage = Boolean(image) && !failed;

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={alt || workspaceName}
        className={`${className} object-cover`}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div
      className={className}
      style={{ backgroundColor: color }}
      aria-label={alt || workspaceName}
    >
      {label}
    </div>
  );
}
