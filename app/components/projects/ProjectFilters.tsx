const filters = [
  "All",
  "In Progress",
  "At Risk",
  "Planning",
  "Completed",
];

export default function ProjectFilters() {
  return (
    <div className="flex items-center gap-3">
      {filters.map((filter, index) => (
        <button
          key={filter}
          className={`rounded-2xl px-6 py-3 text-[16px] transition ${
            index === 0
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