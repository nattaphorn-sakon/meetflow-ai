import { Calendar, Video } from "lucide-react";

type ProjectHeroProps = {
  project: {
    id: number;
    title: string;
    description: string;
    status: string;
    progress: number;
    tasks: number;
    dueDate: string;
  };
  onStartMeeting?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

export default function ProjectHero({
  project,
  onStartMeeting,
}: ProjectHeroProps) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-8">
      <div className="flex justify-between">
        {/* Left */}
        <div className="flex gap-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-2xl font-bold text-white">
            {project.title.charAt(0)}
          </div>

          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              {project.title}
            </h1>

            <div className="mt-3 flex items-center gap-4">
              <span className="rounded-full bg-blue-100 px-4 py-1 text-sm font-medium text-blue-600">
                {project.status}
              </span>

              <div className="flex items-center gap-2 text-gray-500">
                <Calendar size={16} />
                <span>Due {project.dueDate}</span>
              </div>
            </div>

            <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-500">
              {project.description}
            </p>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-start gap-5">
          <div className="flex -space-x-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-blue-600 font-semibold text-white">
              SJ
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-purple-500 font-semibold text-white">
              MC
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-green-500 font-semibold text-white">
              EW
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-orange-500 font-semibold text-white">
              JL
            </div>
          </div>

          <button
            type="button"
            onClick={onStartMeeting}
            className="flex items-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-white hover:bg-blue-700"
          >
            <Video size={18} />
            Start Meeting
          </button>
        </div>
      </div>
    </div>
  );
}