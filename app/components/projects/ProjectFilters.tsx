"use client";

const filters = ["All", "In Progress", "At Risk", "Planning", "Completed"];

type ProjectFiltersProps = {
  value?: string;
  onChange?: (value: string) => void;
};

export default function ProjectFilters({
  value = "All",
  onChange,
}: ProjectFiltersProps) {
  return (
    <div className="flex items-center gap-3">
      {filters.map((filter) => (
        <button
          key={filter}
          type="button"
          onClick={() => onChange?.(filter)}
          className={`rounded-2xl px-6 py-3 text-[16px] transition ${
            value === filter
              ? "bg-blue-600 text-white"
              : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          {filter}
        </button>
      ))}
    </div>
  );
}
