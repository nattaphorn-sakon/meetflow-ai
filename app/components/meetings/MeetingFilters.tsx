"use client";

type Props = {
  filter: "Upcoming" | "Past";
  setFilter: React.Dispatch<
    React.SetStateAction<"Upcoming" | "Past">
  >;
};

export default function MeetingFilters({
  filter,
  setFilter,
}: Props) {
  return (
    <div className="flex gap-3">

      <button
        onClick={() => setFilter("Upcoming")}
        className={`rounded-full px-7 py-3 font-medium transition ${
          filter === "Upcoming"
            ? "bg-blue-600 text-white"
            : "bg-gray-100 text-gray-600"
        }`}
      >
        Upcoming
      </button>

      <button
        onClick={() => setFilter("Past")}
        className={`rounded-full px-7 py-3 font-medium transition ${
          filter === "Past"
            ? "bg-blue-600 text-white"
            : "bg-gray-100 text-gray-600"
        }`}
      >
        Past
      </button>

    </div>
  );
}