import type { Meeting } from "@/app/types";
import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileLink from "@/app/components/ui/ProfileLink";
import { LivePersonLabel } from "@/app/components/ui/LivePersonLabel";

type ParticipantsCardProps = {
  meeting: Meeting;
};

export default function ParticipantsCard({
  meeting,
}: ParticipantsCardProps) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <h2 className="mb-6 text-2xl font-semibold">
        {meeting.members.length} Participants
      </h2>

      <div className="space-y-4">

        {meeting.members.map((member) => (

          <div
            key={member.userId ?? member.email ?? member.initials}
            className="flex items-center gap-4"
          >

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
              className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full font-semibold text-white"
            />

            <div>

              <p className="font-medium hover:underline">
                <LivePersonLabel userId={member.userId} name={member.name ?? member.initials} email={member.email} />
              </p>

              <p className="text-sm text-gray-500">
                Team Member
              </p>

            </div>
          </ProfileLink>

          </div>

        ))}

      </div>

    </div>
  );
}