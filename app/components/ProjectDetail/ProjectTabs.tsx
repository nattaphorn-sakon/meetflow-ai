"use client";

type ProjectTabsProps = {
  value?: string;
  onChange?: (tab: string) => void;
};

export default function ProjectTabs({
  value = "Overview",
  onChange,
}: ProjectTabsProps) {
  const tabs = ["Overview", "Members", "Meetings", "Tasks", "Activity"];

  return (
    <div className="border-b border-gray-200">
      <div className="flex gap-8">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onChange?.(tab)}
            className={`pb-4 text-[15px] font-medium ${
              tab === value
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
