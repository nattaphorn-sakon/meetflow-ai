"use client";

import type { MeetingListTab } from "@/app/lib/meeting-status";

type Props = {
  filter: MeetingListTab;
  setFilter: React.Dispatch<React.SetStateAction<MeetingListTab>>;
};

const tabs: MeetingListTab[] = ["All", "Upcoming", "Live", "Past"];

export default function MeetingFilters({ filter, setFilter }: Props) {
  return (
    <div className="flex gap-3">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => setFilter(tab)}
          className={`rounded-full px-7 py-3 font-medium transition ${
            filter === tab ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"
          }`}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}