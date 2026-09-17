"use client";

import type { MeetingListTab } from "@/app/lib/meeting-status";

type Props = {
  filter: MeetingListTab;
  setFilter: React.Dispatch<React.SetStateAction<MeetingListTab>>;
};

const tabs: MeetingListTab[] = ["All", "Upcoming", "Live", "Past"];

export default function MeetingFilters({ filter, setFilter }: Props) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:gap-3">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => setFilter(tab)}
          className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-medium transition sm:px-7 sm:py-3 sm:text-base ${
            filter === tab
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
