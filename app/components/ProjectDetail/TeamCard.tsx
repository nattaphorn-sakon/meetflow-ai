"use client";

import type { Project } from "@/app/types";
import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileLink from "@/app/components/ui/ProfileLink";
import { LivePersonLabel } from "@/app/components/ui/LivePersonLabel";

type TeamCardProps = {
  project: Pick<Project, "members">;
  onAddMember?: () => void;
  onRemoveMember?: (name: string) => void;
};

export default function TeamCard({
  project,
  onAddMember,
  onRemoveMember,
}: TeamCardProps) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Team</h2>
        {onAddMember && (
          <button
            type="button"
            onClick={onAddMember}
            className="text-sm font-medium text-blue-600"
          >
            Add Member
          </button>
        )}
      </div>

      <div className="space-y-5">
        {project.members.map((member) => (
          <div key={member.userId ?? member.email ?? member.name} className="flex items-center justify-between gap-4">
            <ProfileLink
              userId={member.userId}
              className="flex items-center gap-4"
            >
              <UserAvatar
                profileLink={false}
                src={member.profileImage}
                userId={member.userId}
                email={member.email}
                name={member.name}
                className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
              />
              <div>
                <h3 className="font-medium text-gray-900 hover:underline">
                  <LivePersonLabel userId={member.userId} name={member.name} email={member.email} />
                </h3>
                <p className="text-sm text-gray-500">{member.role}</p>
              </div>
            </ProfileLink>
            {onRemoveMember && (
              <button
                type="button"
                onClick={() => onRemoveMember(member.name)}
                className="text-xs text-red-500"
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
