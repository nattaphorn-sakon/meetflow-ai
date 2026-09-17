"use client";

import { useEffect, useState } from "react";
import { Download, FileSpreadsheet, Users, Video, CheckSquare, FolderKanban, Briefcase, Sparkles } from "lucide-react";

import { useToast } from "@/app/components/ui/Toast";
import { apiRequest } from "@/app/lib/api-client";

type AdminReportType =
  | "users"
  | "meetings"
  | "tasks"
  | "workspaces"
  | "projects"
  | "summaries"
  | "full";

type Summary = {
  users: number;
  meetings: number;
  tasks: number;
  workspaces: number;
  projects: number;
  summaries: number;
};

const REPORTS: { id: AdminReportType; title: string; desc: string }[] = [
  { id: "users", title: "Users", desc: "All accounts, roles, and activity" },
  { id: "meetings", title: "Meetings", desc: "Every meeting across workspaces" },
  { id: "tasks", title: "Tasks", desc: "All tasks, assignees, and status" },
  { id: "workspaces", title: "Workspaces", desc: "Workspaces, owners, and size" },
  { id: "projects", title: "Projects", desc: "All projects, status, and progress" },
  { id: "summaries", title: "AI Summaries", desc: "Generated meeting summaries" },
  { id: "full", title: "Full system", desc: "All sheets in one Excel file" },
];

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [reportType, setReportType] = useState<AdminReportType>("users");
  const [rangeType, setRangeType] = useState<"all" | "this_month" | "this_year" | "custom">("all");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await apiRequest<Summary>("/api/admin/reports");
      if (cancelled) return;
      if (!result.ok || !result.data) {
        showToast(result.message || "Unable to load report totals", "error");
        return;
      }
      setSummary(result.data);
    })();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const download = async () => {
    setDownloading(true);
    try {
      const response = await fetch("/api/admin/reports/export", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportType,
          dateRange: {
            type: rangeType,
            start: start || null,
            end: end || null,
          },
        }),
      });
      if (!response.ok) {
        let message = "Unable to export report";
        try {
          const payload = (await response.json()) as { message?: string };
          if (payload.message) message = payload.message;
        } catch {
          // keep default
        }
        showToast(message, "error");
        return;
      }
      const blob = await response.blob();
      const header = response.headers.get("Content-Disposition") || "";
      const match = header.match(/filename="([^"]+)"/);
      const fileName = match?.[1] || `meetflow-admin-${reportType}.xlsx`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast("Report downloaded");
    } catch {
      showToast("Unable to export report", "error");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500 mt-1">
          Export system-wide data from the database as Excel files
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6 xl:gap-4">
        {[
          { label: "Users", value: summary?.users, icon: Users },
          { label: "Workspaces", value: summary?.workspaces, icon: FolderKanban },
          { label: "Projects", value: summary?.projects, icon: Briefcase },
          { label: "Meetings", value: summary?.meetings, icon: Video },
          { label: "Tasks", value: summary?.tasks, icon: CheckSquare },
          { label: "AI Summaries", value: summary?.summaries, icon: Sparkles },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <item.icon className="mb-3 h-5 w-5 text-blue-600" />
            <p className="text-2xl font-semibold text-gray-900">
              {summary ? item.value ?? 0 : "—"}
            </p>
            <p className="mt-1 text-sm text-gray-500">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-blue-600" />
          <div>
            <h2 className="text-base font-semibold text-gray-900">Export Excel</h2>
            <p className="text-xs text-gray-500">Choose a report, then download real database data</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {REPORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setReportType(item.id)}
              className={`rounded-xl border p-4 text-left transition ${
                reportType === item.id
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <p className="text-sm font-semibold text-gray-900">{item.title}</p>
              <p className="mt-1 text-xs text-gray-500">{item.desc}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">
              Date range
            </label>
            <select
              value={rangeType}
              onChange={(event) =>
                setRangeType(event.target.value as typeof rangeType)
              }
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700"
            >
              <option value="all">All time</option>
              <option value="this_month">This month</option>
              <option value="this_year">This year</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          {rangeType === "custom" ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">From</label>
                <input
                  type="date"
                  value={start}
                  onChange={(event) => setStart(event.target.value)}
                  className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">To</label>
                <input
                  type="date"
                  value={end}
                  onChange={(event) => setEnd(event.target.value)}
                  className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700"
                />
              </div>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => void download()}
            disabled={downloading}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {downloading ? "Preparing..." : "Download Excel"}
          </button>
        </div>
      </div>
    </div>
  );
}
