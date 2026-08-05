import { projects } from "@/app/data/projects";

type TaskSummaryProps = {
  project: (typeof projects)[number];
};

export default function TaskSummary({
  project,
}: TaskSummaryProps) {
  const stats = [
    {
      title: "To Do",
      value: project.taskSummary.todo,
      color: "text-gray-600",
      bg: "bg-gray-50",
    },
    {
      title: "In Progress",
      value: project.taskSummary.inProgress,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Done",
      value: project.taskSummary.completed,
      color: "text-green-600",
      bg: "bg-green-50",
    },
  ];

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-6 text-2xl font-semibold">
        Task Summary
      </h2>

      <div className="grid grid-cols-3 gap-5">
        {stats.map((item) => (
          <div
            key={item.title}
            className={`rounded-2xl py-8 text-center ${item.bg}`}
          >
            <h3 className={`text-5xl font-bold ${item.color}`}>
              {item.value}
            </h3>

            <p className="mt-3 text-gray-500">
              {item.title}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}