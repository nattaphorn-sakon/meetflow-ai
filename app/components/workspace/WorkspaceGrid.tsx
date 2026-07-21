import WorkspaceCard from "./WorkspaceCard";

const workspaces = [
  {
    name: "Acme Corp",
    owner: "Owner",
    plan: "Business plan",
    members: 24,
    projects: 12,
    color: "bg-blue-600",
    active: true,
  },
  {
    name: "Side Project",
    owner: "Admin",
    plan: "Free plan",
    members: 3,
    projects: 4,
    color: "bg-purple-500",
  },
  {
    name: "Personal",
    owner: "Owner",
    plan: "Free plan",
    members: 1,
    projects: 7,
    color: "bg-green-500",
  },
];

export default function WorkspaceGrid() {
  return (
    <div className="grid gap-6 xl:grid-cols-3 lg:grid-cols-2 md:grid-cols-1">
      {workspaces.map((item) => (
        <WorkspaceCard
          key={item.name}
          {...item}
        />
      ))}
    </div>
  );
}