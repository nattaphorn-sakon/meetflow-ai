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
    <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:gap-3">
      {filters.map((filter) => (
        <button
          key={filter}
          type="button"
          onClick={() => onChange?.(filter)}
          className={`shrink-0 rounded-2xl px-4 py-2.5 text-sm transition sm:px-6 sm:py-3 sm:text-[16px] ${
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
