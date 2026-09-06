import type { DashboardDto } from "@/app/lib/api";
import { todayKeyInTimeZone } from "@/app/lib/time";

type WeeklyChartProps = {
  data: DashboardDto["weeklyActivity"];
  timeZone?: string;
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

function todayIso(timeZone?: string) {
  return todayKeyInTimeZone(timeZone);
}

function countLabel(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function HeatCell({
  value,
  tone,
}: {
  value: number;
  tone: "meetings" | "tasks";
}) {
  if (value <= 0) {
    return (
      <div className="flex h-12 items-center justify-center rounded-xl bg-[#F8FAFC] text-sm font-semibold text-gray-400">
        0
      </div>
    );
  }
  const color =
    tone === "meetings"
      ? value >= 4
        ? "bg-[#3B5BFF] text-white"
        : value >= 2
          ? "bg-[#9DB4FF] text-white"
          : "bg-[#EEF4FF] text-[#3B5BFF]"
      : value >= 4
        ? "bg-green-600 text-white"
        : value >= 2
          ? "bg-green-300 text-green-900"
          : "bg-[#ECFDF3] text-green-600";
  return (
    <div
      className={`flex h-12 items-center justify-center rounded-xl text-sm font-semibold ${color}`}
    >
      {value}
    </div>
  );
}

export default function WeeklyChart({ data, timeZone }: WeeklyChartProps) {
  const days = sevenDayActivity(data);
  const today = todayIso(timeZone);
  const meetingTotal = days.reduce((sum, item) => sum + item.meetings, 0);
  const taskTotal = days.reduce((sum, item) => sum + item.tasks, 0);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#111827]">Weekly Activity</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            {countLabel(meetingTotal, "meeting", "meetings")} ·{" "}
            {countLabel(taskTotal, "task", "tasks")} this week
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

      <div className="mt-5 flex flex-1 flex-col justify-center gap-3">
        <div className="grid grid-cols-7 gap-2">
          {days.map((item) => {
            const isToday = item.date === today;
            return (
              <div key={item.day} className="text-center">
                <p
                  className={`text-xs font-semibold ${
                    isToday ? "text-[#3B5BFF]" : "text-gray-500"
                  }`}
                >
                  {item.day}
                </p>
                {isToday ? (
                  <p className="text-[10px] font-medium text-[#3B5BFF]">Today</p>
                ) : (
                  <p className="text-[10px] text-transparent">.</p>
                )}
              </div>
            );
          })}
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
            Meetings
          </p>
          <div className="grid grid-cols-7 gap-2">
            {days.map((item) => (
              <HeatCell
                key={`${item.day}-m`}
                value={item.meetings}
                tone="meetings"
              />
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
            Tasks
          </p>
          <div className="grid grid-cols-7 gap-2">
            {days.map((item) => (
              <HeatCell key={`${item.day}-t`} value={item.tasks} tone="tasks" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
