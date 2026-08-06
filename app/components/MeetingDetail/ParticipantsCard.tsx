import { meetings } from "@/app/data/meetings";

type ParticipantsCardProps = {
  meeting: (typeof meetings)[number];
};

export default function ParticipantsCard({
  meeting,
}: ParticipantsCardProps) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <h2 className="mb-6 text-2xl font-semibold">
        Participants
      </h2>

      <div className="space-y-4">

        {meeting.members.map((member) => (

          <div
            key={member.initials}
            className="flex items-center gap-4"
          >

            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full font-semibold text-white ${member.color}`}
            >
              {member.initials}
            </div>

            <div>

              <p className="font-medium">
                {member.initials}
              </p>

              <p className="text-sm text-gray-500">
                Team Member
              </p>

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}