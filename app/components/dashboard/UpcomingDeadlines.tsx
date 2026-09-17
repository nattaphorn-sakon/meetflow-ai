"use client";

import Link from "next/link";
import type { DashboardDto } from "@/app/lib/api";
import { formatProjectDue, projectStatusStyle } from "@/app/lib/project-display";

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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item) => {
            const statusStyle = projectStatusStyle(item.status);
            return (
              <Link
                key={item.id}
                href={`/projects/${item.id}`}
                className="flex h-full flex-col rounded-2xl border border-[#E5E7EB] bg-white p-4"
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="text-base font-medium text-[#111827]">{item.title}</h3>
                  {item.status ? (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle.badge}`}
                    >
                      {item.status}
                    </span>
                  ) : null}
                </div>
                <p className="mb-4 text-sm text-gray-500">
                  Due {formatProjectDue(item.dueDate)}
                </p>
                <div className="mt-auto h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${statusStyle.progress}`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
                <p className={`mt-2 text-sm ${statusStyle.text}`}>
                  {item.progress}% complete
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
