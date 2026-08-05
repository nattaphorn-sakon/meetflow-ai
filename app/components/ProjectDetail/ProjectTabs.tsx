export default function ProjectTabs() {
  const tabs = [
    "Overview",
    "Members",
    "Meetings",
    "Tasks",
    "Activity",
  ];

  return (
    <div className="border-b border-gray-200">
      <div className="flex gap-8">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={`pb-4 text-[15px] font-medium ${
              tab === "Overview"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-gray-500"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>
    </div>
  );
}