export default function WeeklyChart() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#111827]">
            Weekly Activity
          </h2>

          <p className="mt-0.5 text-sm text-gray-500">
            Meetings and tasks this week
          </p>
        </div>

        <div className="flex gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3B5BFF]"></span>
            Meetings
          </div>

          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-green-500"></span>
            Tasks
          </div>
        </div>
      </div>

      <div className="mt-5 flex h-[220px] items-center justify-center rounded-xl bg-[#F8FAFC] text-sm text-gray-400">
        Weekly Chart
      </div>
    </div>
  );
}
