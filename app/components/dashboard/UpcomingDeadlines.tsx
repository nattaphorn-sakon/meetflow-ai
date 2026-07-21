const deadlines = [
  {
    title: "Mobile App v2",
    date: "Due Jul 15",
    progress: 65,
    color: "bg-red-500",
    badge: "Urgent",
    badgeColor: "text-red-500",
    card: "border-red-100 bg-red-50/50",
  },
  {
    title: "API Documentation",
    date: "Due Jul 20",
    progress: 40,
    color: "bg-amber-500",
    card: "",
  },
  {
    title: "Design System v3",
    date: "Due Jul 28",
    progress: 80,
    color: "bg-green-500",
    card: "",
  },
  {
    title: "Q3 Marketing Assets",
    date: "Due Aug 1",
    progress: 25,
    color: "bg-violet-500",
    card: "",
  },
];

export default function UpcomingDeadlines() {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">

      <h2 className="mb-5 text-xl font-semibold text-[#111827]">
        Upcoming Deadlines
      </h2>

      <div className="grid grid-cols-4 gap-4">

        {deadlines.map((item) => (

          <div
            key={item.title}
            className={`flex h-full flex-col rounded-2xl border p-4 ${
              item.card || "border-[#E5E7EB] bg-white"
            }`}
          >

            <div className="mb-2 flex items-start justify-between gap-2">

              <h3 className="text-base font-medium text-[#111827]">
                {item.title}
              </h3>

              {item.badge && (
                <span
                  className={`shrink-0 text-xs font-semibold ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              )}

            </div>

            <p className="mb-4 text-sm text-gray-500">
              {item.date}
            </p>

            <div className="mt-auto h-1.5 overflow-hidden rounded-full bg-gray-100">

              <div
                className={`h-full rounded-full ${item.color}`}
                style={{
                  width: `${item.progress}%`,
                }}
              />

            </div>

            <p className="mt-2 text-sm text-gray-500">
              {item.progress}% complete
            </p>

          </div>

        ))}

      </div>

    </div>
  );
}
