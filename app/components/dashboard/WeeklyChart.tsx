import type { DashboardDto } from "@/app/lib/api";

type WeeklyChartProps = {
  data: DashboardDto["weeklyActivity"];
};

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function sevenDayActivity(data: DashboardDto["weeklyActivity"]) {
  const byDay = new Map(data.map((item) => [item.day, item]));
  return WEEK_DAYS.map((day) => {
    const item = byDay.get(day);
    return {
      day,
      date: item?.date ?? "",
      meetings: item?.meetings ?? 0,
      tasks: item?.tasks ?? 0,
    };
  });
}

export default function WeeklyChart({ data }: WeeklyChartProps) {
  const days = sevenDayActivity(data);
  const max = Math.max(
    1,
    ...days.map((item) => Math.max(item.meetings, item.tasks))
  );

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#111827]">Weekly Activity</h2>
          <p className="mt-0.5 text-sm text-gray-500">Meetings and tasks this week</p>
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
      <div className="mt-5 flex h-[220px] items-end justify-around rounded-xl bg-[#F8FAFC] px-4 pb-8 pt-4">
        {days.map((item) => (
          <div key={item.day} className="flex h-full flex-col items-center justify-end gap-2">
            <div className="flex h-full items-end gap-1">
              <div
                className="w-3 min-h-px rounded-t bg-[#3B5BFF]"
                style={{ height: `${(item.meetings / max) * 100}%` }}
              />
              <div
                className="w-3 min-h-px rounded-t bg-green-500"
                style={{ height: `${(item.tasks / max) * 100}%` }}
              />
            </div>
            <span className="text-xs text-gray-500">{item.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
