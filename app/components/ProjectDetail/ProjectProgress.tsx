type ProjectProgressProps = {
  project: {
    progress: number;
    tasks: number;
    taskSummary?: {
      todo: number;
      inProgress: number;
      completed: number;
    };
  };
};

export default function ProjectProgress({
  project,
}: ProjectProgressProps) {
  const completed = project.taskSummary?.completed
    ?? Math.round((project.tasks * project.progress) / 100);
  const inProgress = project.taskSummary?.inProgress
    ?? Math.max(Math.round((project.tasks - completed) * 0.6), 0);
  const todo = project.taskSummary?.todo
    ?? Math.max(project.tasks - completed - inProgress, 0);

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-gray-900">
          Overall Progress
        </h2>

        <span className="text-2xl font-bold text-blue-600">
          {project.progress}%
        </span>
      </div>

      {/* Progress Bar */}
      <div className="mt-6 h-3 rounded-full bg-gray-200">
        <div
          className="h-3 rounded-full bg-blue-600"
          style={{ width: `${project.progress}%` }}
        />
      </div>

      {/* Stats */}
      <div className="mt-6 flex gap-8 text-base">
        <span className="text-gray-500">
          {project.tasks} tasks total
        </span>

        <span className="font-medium text-green-600">
          {completed} completed
        </span>

        <span className="font-medium text-blue-600">
          {inProgress} in progress
        </span>

        <span className="font-medium text-gray-600">
          {todo} to do
        </span>
      </div>
    </div>
  );
}