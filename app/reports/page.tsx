"use client";

import {
  Video,
  Clock3,
  Users,
  TrendingUp,
  FileText,
  Download,
  Plus,
  ChevronDown,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/app/context/AppContext";
import { api, type ReportsDto } from "@/app/lib/api";
import GenerateReportModal from "@/app/components/reports/GenerateReportModal";
import { workspaceNumericId } from "@/app/lib/workspace";

const emptyReports: ReportsDto = {
  totalMeetings: 0,
  totalHours: 0,
  participants: 0,
  aiSummaries: 0,
  projectCount: 0,
  meetingTrend: [
    { week: "", count: 0 },
    { week: "", count: 0 },
    { week: "", count: 0 },
    { week: "", count: 0 },
  ],
  taskStatus: { completed: 0, inProgress: 0, todo: 0 },
  downloadHistory: [],
};

function trendPath(counts: number[]) {
  const max = Math.max(1, ...counts);
  const points = counts.map((count, index) => {
    const x = counts.length === 1 ? 0 : (index / (counts.length - 1)) * 600;
    const y = 216 - (count / max) * 176;
    return `${x} ${y}`;
  });
  if (points.length === 0) return "M 0 216 L 600 216";
  return `M ${points.join(" L ")}`;
}

export default function ReportsPage() {
  const { projects, workspaces, activeWorkspace, activeWorkspaceId } = useApp();
  const [projectFilter, setProjectFilter] = useState("All");
  const [reports, setReports] = useState<ReportsDto>(emptyReports);
  const [modalOpen, setModalOpen] = useState(false);
  const [historyTick, setHistoryTick] = useState(0);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const projectMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!projectMenuOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (!projectMenuRef.current?.contains(event.target as Node)) {
        setProjectMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [projectMenuOpen]);

  useEffect(() => {
    setProjectFilter("All");
    setReports(emptyReports);
  }, [activeWorkspaceId]);

  useEffect(() => {
    const workspaceId = workspaceNumericId(activeWorkspace);
    if (!workspaceId) {
      setReports(emptyReports);
      return;
    }
    const selected = projects.find(
      (item) => item.title === projectFilter && item.workspaceId === activeWorkspaceId
    );
    let cancelled = false;
    void api
      .reports({
        workspaceId,
        projectId: projectFilter === "All" ? undefined : selected?.id,
      })
      .then((result) => {
        if (cancelled) return;
        if (!result.ok || !result.data) {
          setReports(emptyReports);
          return;
        }
        setReports({
          ...emptyReports,
          ...result.data,
          meetingTrend:
            result.data.meetingTrend?.length === 4
              ? result.data.meetingTrend
              : emptyReports.meetingTrend,
          taskStatus: result.data.taskStatus ?? emptyReports.taskStatus,
          downloadHistory: result.data.downloadHistory ?? [],
        });
      });
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace, activeWorkspaceId, projectFilter, projects, historyTick]);

  const completed = reports.taskStatus.completed;
  const inProgress = reports.taskStatus.inProgress;
  const todo = reports.taskStatus.todo;
  const taskTotal = completed + inProgress + todo;
  const completedDeg = taskTotal ? (completed / taskTotal) * 360 : 0;
  const inProgressDeg = taskTotal ? (inProgress / taskTotal) * 360 : 0;
  const donutBackground =
    taskTotal === 0
      ? "#e5e7eb"
      : `conic-gradient(#24d47b 0deg ${completedDeg}deg, #4353e8 ${completedDeg}deg ${completedDeg + inProgressDeg}deg, #d8d8d8 ${completedDeg + inProgressDeg}deg 360deg)`;
  const line = trendPath(reports.meetingTrend.map((item) => item.count));
  const area = `${line} L 600 260 L 0 260 Z`;

  const stats = [
    {
      number: String(reports.totalMeetings),
      title: "Total Meetings",
      detail: `${reports.projectCount ?? projects.length} projects`,
      icon: Video,
      iconClass: "pink",
    },
    {
      number: `${reports.totalHours}h`,
      title: "Total Hours",
      detail: "from meeting duration",
      icon: Clock3,
      iconClass: "yellow",
    },
    {
      number: String(reports.participants),
      title: "Participants",
      detail: "unique attendees",
      icon: Users,
      iconClass: "purple",
    },
    {
      number: String(reports.aiSummaries),
      title: "AI Summaries",
      detail: "Generated summaries",
      icon: TrendingUp,
      iconClass: "green",
    },
  ];

  const projectOptions = useMemo(
    () => projects.filter((item) => item.workspaceId === activeWorkspaceId),
    [projects, activeWorkspaceId]
  );

  const downloadHistoryFile = async (id?: number) => {
    if (!id) return;
    const response = await fetch(`/api/reports/history/${id}`, {
      credentials: "include",
    });
    if (!response.ok) return;
    const blob = await response.blob();
    const header = response.headers.get("Content-Disposition") || "";
    const match = header.match(/filename="([^"]+)"/);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = match?.[1] || "meetflow-report.xlsx";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="reports-page">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p>Meeting analytics and performance insights</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative" ref={projectMenuRef}>
            <button
              type="button"
              onClick={() => setProjectMenuOpen((open) => !open)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-gray-200 px-4 text-sm"
            >
              <span>
                {projectFilter === "All" ? "All projects" : projectFilter}
              </span>
              <ChevronDown size={16} strokeWidth={2} className="shrink-0" />
            </button>
            {projectMenuOpen ? (
              <div className="absolute right-0 z-20 mt-1 min-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white py-1 shadow-lg">
                <button
                  type="button"
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-50"
                  onClick={() => {
                    setProjectFilter("All");
                    setProjectMenuOpen(false);
                  }}
                >
                  All projects
                </button>
                {projectOptions.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-50"
                    onClick={() => {
                      setProjectFilter(project.title);
                      setProjectMenuOpen(false);
                    }}
                  >
                    {project.title}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={16} strokeWidth={2.5} />
            Generate Report
          </button>
        </div>
      </div>

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="stat-card" key={stat.title}>
              <div className={`stat-icon ${stat.iconClass}`}>
                <Icon size={20} strokeWidth={2} />
              </div>
              <div className="stat-number">{stat.number}</div>
              <div className="stat-title">{stat.title}</div>
              <div className={`stat-detail ${stat.iconClass}`}>{stat.detail}</div>
            </div>
          );
        })}
      </section>

      <section className="chart-row">
        <div className="card trend-card">
          <h2>Meeting Trend</h2>
          <div className="trend-chart">
            <div className="y-label y16">16</div>
            <div className="y-label y12">12</div>
            <div className="y-label y8">8</div>
            <div className="y-label y4">4</div>
            <div className="y-label y0">0</div>
            <div className="grid-line line16" />
            <div className="grid-line line12" />
            <div className="grid-line line8" />
            <div className="grid-line line4" />
            <div className="grid-line line0" />
            <svg className="trend-svg" viewBox="0 0 600 260" preserveAspectRatio="none">
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b7cff" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#8b7cff" stopOpacity="0.08" />
                </linearGradient>
              </defs>
              <path d={area} fill="url(#trendGradient)" />
              <path d={line} fill="none" stroke="#7768ff" strokeWidth="2.5" />
            </svg>
            <div className="x-label x1">{reports.meetingTrend[0]?.week || ""}</div>
            <div className="x-label x2">{reports.meetingTrend[1]?.week || ""}</div>
            <div className="x-label x3">{reports.meetingTrend[2]?.week || ""}</div>
            <div className="x-label x4">{reports.meetingTrend[3]?.week || ""}</div>
          </div>
        </div>

        <div className="card task-card">
          <h2>Task Status</h2>
          <div className="donut-wrapper">
            <div className="donut" style={{ background: donutBackground }}>
              <div className="donut-inner" />
            </div>
          </div>
          <div className="status-list">
            <div className="status-row">
              <span className="status-dot" style={{ backgroundColor: "#24d47b" }} />
              <span className="status-label">Completed</span>
              <strong className="status-value">{completed}</strong>
            </div>
            <div className="status-row">
              <span className="status-dot" style={{ backgroundColor: "#4353e8" }} />
              <span className="status-label">In Progress</span>
              <strong className="status-value">{inProgress}</strong>
            </div>
            <div className="status-row">
              <span className="status-dot" style={{ backgroundColor: "#d8d8d8" }} />
              <span className="status-label">To Do</span>
              <strong className="status-value">{todo}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="card download-card">
        <h2>Download History</h2>
        <div className="download-list">
          {reports.downloadHistory.length === 0 ? (
            <p className="text-sm text-gray-500">No downloads yet</p>
          ) : (
            reports.downloadHistory.map((file, index) => (
              <div className="download-row" key={file.id ?? `${file.name}-${index}`}>
                <div className="file-left">
                  <div className="file-icon">
                    <FileText size={20} strokeWidth={2} />
                  </div>
                  <div>
                    <div className="file-name">{file.name}</div>
                    <div className="file-meta">
                      {file.date} • {file.size}
                    </div>
                  </div>
                </div>
                <button
                  className="download-button"
                  type="button"
                  onClick={() => void downloadHistoryFile(file.id)}
                >
                  <Download size={15} strokeWidth={2.5} />
                  Download
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      <GenerateReportModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onExported={() => setHistoryTick((value) => value + 1)}
      />

      {/* PAGE STYLE */}
      <style jsx>{`

        .reports-page {
          width: 100%;
          color: #374151;
        }


        /* =========================
           PAGE HEADER
        ========================== */

        .page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
        }

        .page-header h1 {
          margin: 0;
          color: #374151;
          font-size: 28px;
          line-height: 1.2;
          font-weight: 800;
          letter-spacing: -0.5px;
        }

        .page-header p {
          margin: 6px 0 0;
          color: #6b7280;
          font-size: 14px;
          font-weight: 400;
        }


        /* =========================
           STATS
        ========================== */

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 16px;
        }

        .stat-card {
          min-height: 138px;
          border: 1px solid #d9dde3;
          border-radius: 8px;
          padding: 14px 16px;
          background: #ffffff;
          transition: transform 180ms ease, box-shadow 180ms ease;
          cursor: pointer;
        }

        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.06);
        }

        .stat-icon {
          width: 39px;
          height: 39px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 12px;
        }

        .stat-icon.pink {
          background: #f9e2f9;
          color: #d63bd8;
        }

        .stat-icon.yellow {
          background: #e5dec4;
          color: #8c741c;
        }

        .stat-icon.purple {
          background: #f1edff;
          color: #7548ff;
        }

        .stat-icon.green {
          background: #d8eedb;
          color: #31a850;
        }

        .stat-number {
          font-size: 23px;
          font-weight: 750;
          color: #374151;
          line-height: 1.1;
        }

        .stat-title {
          margin-top: 4px;
          color: #6b7280;
          font-size: 12px;
          font-weight: 600;
        }

        .stat-detail {
          margin-top: 2px;
          font-size: 11px;
          font-weight: 500;
        }

        .stat-detail.pink {
          color: #dd42d8;
        }

        .stat-detail.yellow {
          color: #8c741c;
        }

        .stat-detail.purple {
          color: #735cff;
        }

        .stat-detail.green {
          color: #2daa50;
        }


        /* =========================
           CARDS
        ========================== */

        .card {
          border: 1px solid #d9dde3;
          border-radius: 8px;
          background: #ffffff;
        }

        .card h2 {
          margin: 0;
          color: #374151;
          font-size: 18px;
          font-weight: 700;
          letter-spacing: -0.2px;
        }


        /* =========================
           CHART ROW
        ========================== */

        .chart-row {
          display: grid;
          grid-template-columns:
            minmax(0, 2fr)
            minmax(280px, 0.8fr);
          gap: 16px;
          margin-bottom: 16px;
        }


        /* =========================
           MEETING TREND
        ========================== */

        .trend-card {
          height: 337px;
          padding: 18px 16px;
        }

        .trend-chart {
          position: relative;
          height: 260px;
          margin-top: 12px;
          margin-left: 48px;
          margin-right: 40px;
        }

        .grid-line {
          position: absolute;
          left: 0;
          right: 0;
          border-top: 1px solid #e7e7e7;
        }

        .line16 {
          top: 40px;
        }

        .line12 {
          top: 84px;
        }

        .line8 {
          top: 128px;
        }

        .line4 {
          top: 172px;
        }

        .line0 {
          top: 216px;
        }

        .trend-svg {
          position: absolute;
          left: 0;
          right: 0;
          top: 40px;
          width: 100%;
          height: 176px;
        }

        .y-label,
        .x-label {
          position: absolute;
          color: #6b7280;
          font-size: 10px;
        }

        .y-label {
          left: -27px;
        }

        .y16 {
          top: 35px;
        }

        .y12 {
          top: 79px;
        }

        .y8 {
          top: 123px;
        }

        .y4 {
          top: 167px;
        }

        .y0 {
          top: 211px;
        }

        .x-label {
          top: 222px;
        }

        .x1 {
          left: 0;
        }

        .x2 {
          left: 33%;
        }

        .x3 {
          left: 66%;
        }

        .x4 {
          right: 0;
        }


        /* =========================
           TASK STATUS
        ========================== */

        .task-card {
          height: 337px;
          padding: 18px 20px;
        }

        .donut-wrapper {
          display: flex;
          justify-content: center;
          margin-top: 20px;
        }

        .donut {
          width: 146px;
          height: 146px;
          border-radius: 50%;
          position: relative;
        }

        .donut-inner {
          position: absolute;
          width: 83px;
          height: 83px;
          border-radius: 50%;
          background: white;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
        }

        .status-list {
          margin-top: 24px;
        }

        .status-row {
          display: flex;
          align-items: center;
          width: 100%;
          height: 27px;
          font-size: 13px;
        }

        .status-dot {
          display: block;
          width: 12px;
          height: 12px;
          min-width: 12px;
          border-radius: 50%;
          margin-right: 9px;
          flex-shrink: 0;
        }

        .status-label {
          color: #6b7280;
        }

        .status-value {
          margin-left: auto;
          color: #111827;
          font-weight: 700;
        }


        /* =========================
           DOWNLOAD HISTORY
        ========================== */

        .download-card {
          padding: 18px;
        }

        .download-list {
          margin-top: 18px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .download-row {
          min-height: 58px;
          border: 1px solid #d8d8d8;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 15px;
        }

        .file-left {
          display: flex;
          align-items: center;
          min-width: 0;
        }

        .file-icon {
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #dce8ff;
          color: #4564e8;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 12px;
        }

        .file-name {
          color: #111827;
          font-size: 13px;
          font-weight: 650;
        }

        .file-meta {
          margin-top: 4px;
          color: #9ca3af;
          font-size: 10px;
        }

        .download-button {
          border: none;
          background: #4353e8;
          color: white;
          border-radius: 18px;
          padding: 7px 14px;
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          flex-shrink: 0;
        }

        .download-button:hover {
          opacity: 0.9;
        }


        /* =========================
           RESPONSIVE
        ========================== */

        @media (max-width: 1100px) {

          .page-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }

          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .chart-row {
            grid-template-columns: 1fr;
          }

        }


        @media (max-width: 650px) {

          .page-header h1 {
            font-size: 22px;
          }

          .stats-grid {
            grid-template-columns: 1fr;
          }

          .download-row {
            gap: 10px;
          }

          .file-name {
            font-size: 12px;
          }

        }

        :global(html.dark) .reports-page {
          color: var(--mf-muted);
        }

        :global(html.dark) .page-header h1,
        :global(html.dark) .stat-number,
        :global(html.dark) .card h2,
        :global(html.dark) .status-value,
        :global(html.dark) .file-name {
          color: var(--mf-text);
        }

        :global(html.dark) .page-header p,
        :global(html.dark) .stat-title,
        :global(html.dark) .y-label,
        :global(html.dark) .x-label,
        :global(html.dark) .status-label,
        :global(html.dark) .file-meta {
          color: var(--mf-muted);
        }

        :global(html.dark) .stat-card,
        :global(html.dark) .card {
          background: var(--mf-card);
          border-color: var(--mf-border);
        }

        :global(html.dark) .grid-line {
          border-top-color: var(--mf-border);
        }

        :global(html.dark) .donut-inner {
          background: var(--mf-card);
        }

        :global(html.dark) .download-row {
          border-color: var(--mf-border);
        }

      `}</style>

    </div>
  );
}