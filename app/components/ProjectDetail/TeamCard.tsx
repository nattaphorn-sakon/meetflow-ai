import { projects } from "@/app/data/projects";

type TeamCardProps = {
  project: (typeof projects)[number];
};

export default function TeamCard({
  project,
}: TeamCardProps) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-6 text-2xl font-semibold">
        Team
      </h2>

      <div className="space-y-5">
        {project.members.map((member) => (
          <div
            key={member.name}
            className="flex items-center gap-4"
          >
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-semibold text-white ${member.color}`}
            >
              {member.initials}
            </div>

            <div>
              <h3 className="font-medium text-gray-900">
                {member.name}
              </h3>

              <p className="text-sm text-gray-500">
                {member.role}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}