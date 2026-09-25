"use client";

import { useEffect, useState } from "react";

import ProfileLink from "@/app/components/ui/ProfileLink";
import { useLivePerson } from "@/app/hooks/useLivePerson";
import { getAvatarColor, getUserInitials } from "@/app/lib/avatar";
import { servedUploadUrl } from "@/app/lib/upload-url";
import { toUserId } from "@/lib/user-id";

type UserAvatarProps = {
  src?: string | null;
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  userId?: number | string | null;
  email?: string | null;
  initials?: string;
  className?: string;
  alt?: string;
  liveIdentity?: boolean;
  profileLink?: boolean;
};

export default function UserAvatar({
  src,
  name,
  firstName,
  lastName,
  userId,
  email,
  initials: _initials,
  className = "",
  alt = "",
  liveIdentity = true,
  profileLink = true,
}: UserAvatarProps) {
  const live = useLivePerson({
    userId,
    name,
    email,
    profileImage: src,
    firstName,
    lastName,
  });
  const person = liveIdentity
    ? live
    : {
        name: (name ?? `${firstName ?? ""} ${lastName ?? ""}`.trim()).trim(),
        email: email ?? "",
        profileImage: src ?? null,
        firstName: firstName ?? "",
        lastName: lastName ?? "",
      };
  const image = (person.profileImage ?? "").trim();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image]);

  const label = getUserInitials({
    name: person.name,
    firstName: person.firstName,
    lastName: person.lastName,
  });
  const color = getAvatarColor(userId, person.email || person.name || undefined);
  const showImage = Boolean(image) && !failed;

  const avatar = (
    <span
      className={`relative inline-flex aspect-square shrink-0 overflow-hidden ${className}`}
      style={showImage ? undefined : { backgroundColor: color }}
      aria-label={alt || person.name || label}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={servedUploadUrl(image)}
          alt={alt || person.name || label}
          width={80}
          height={80}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center">
          {label}
        </span>
      )}
    </span>
  );

  if (profileLink && toUserId(userId)) {
    return <ProfileLink userId={userId}>{avatar}</ProfileLink>;
  }
  return avatar;
}
