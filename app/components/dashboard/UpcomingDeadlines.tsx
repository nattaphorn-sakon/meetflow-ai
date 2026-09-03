"use client";

import Link from "next/link";
import type { DashboardDto } from "@/app/lib/api";

type UpcomingDeadlinesProps = {
  items: DashboardDto["upcomingDeadlines"];
};

export default function UpcomingDeadlines({ items }: UpcomingDeadlinesProps) {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm shadow-blue-100/20">
      <h2 className="mb-5 text-xl font-semibold text-[#111827]">Upcoming Deadlines</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No upcoming deadlines</p>
      ) : (
        <div className="grid grid-cols-4 gap-4">
          {items.map((item) => {
            const color =
              item.progress < 40
                ? "bg-red-500"
                : item.progress < 70
                  ? "bg-amber-500"
                  : "bg-green-500";
            return (
              <Link
                key={item.id}
                href={`/projects/${item.id}`}
                className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-4"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="text-base font-medium text-[#111827]">{item.title}</h3>
                </div>
                <p className="mb-4 text-sm text-gray-500">Due {item.dueDate}</p>
                <div className="mt-auto h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${color}`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
                <p className="mt-2 text-sm text-gray-500">{item.progress}% complete</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
