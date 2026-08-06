"use client";

import {
  Video,
  Clock3,
  Users,
  TrendingUp,
  FileText,
  Download,
} from "lucide-react";

const stats = [
  {
    number: "44",
    title: "Total Meetings",
    detail: "+18% vs last month",
    icon: Video,
    iconClass: "pink",
  },
  {
    number: "28.2h",
    title: "Total Hours",
    detail: "avg 38 min/meeting",
    icon: Clock3,
    iconClass: "yellow",
  },
  {
    number: "6.2",
    title: "Participants",
    detail: "avg per meeting",
    icon: Users,
    iconClass: "purple",
  },
  {
    number: "38",
    title: "AI Summaries",
    detail: "86% adoption rate",
    icon: TrendingUp,
    iconClass: "green",
  },
];

const downloads = [
  {
    name: "Q4 Roadmap Meeting Summary",
    date: "Jul 7, 2026",
    size: "142 KB",
  },
  {
    name: "June Meeting Report",
    date: "Jul 1, 2026",
    size: "380 KB",
  },
];

export default function ReportsPage() {
  return (
    <div className="reports-page">

      {/* PAGE HEADER */}
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p>Meeting analytics and performance insights</p>
        </div>
      </div>


      {/* STAT CARDS */}
      <section className="stats-grid">

        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className="stat-card"
              key={stat.title}
            >
              <div className={`stat-icon ${stat.iconClass}`}>
                <Icon
                  size={20}
                  strokeWidth={2}
                />
              </div>

              <div className="stat-number">
                {stat.number}
              </div>

              <div className="stat-title">
                {stat.title}
              </div>

              <div className={`stat-detail ${stat.iconClass}`}>
                {stat.detail}
              </div>
            </div>
          );
        })}

      </section>


      {/* CHARTS */}
      <section className="chart-row">

        {/* MEETING TREND */}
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

            <svg
              className="trend-svg"
              viewBox="0 0 600 260"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient
                  id="trendGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#8b7cff"
                    stopOpacity="0.42"
                  />

                  <stop
                    offset="100%"
                    stopColor="#8b7cff"
                    stopOpacity="0.08"
                  />
                </linearGradient>
              </defs>

              <path
                d="
                  M 0 145
                  C 75 100, 125 75, 200 80
                  C 260 82, 300 105, 350 120
                  C 425 145, 500 125, 600 82
                  L 600 260
                  L 0 260
                  Z
                "
                fill="url(#trendGradient)"
              />

              <path
                d="
                  M 0 145
                  C 75 100, 125 75, 200 80
                  C 260 82, 300 105, 350 120
                  C 425 145, 500 125, 600 82
                "
                fill="none"
                stroke="#7768ff"
                strokeWidth="2.5"
              />
            </svg>

            <div className="x-label x1">W1</div>
            <div className="x-label x2">W2</div>
            <div className="x-label x3">W3</div>
            <div className="x-label x4">W4</div>

          </div>

        </div>


        {/* TASK STATUS */}
        <div className="card task-card">

          <h2>Task Status</h2>

          <div className="donut-wrapper">

            <div className="donut">
              <div className="donut-inner" />
            </div>

          </div>


          {/* STATUS LIST */}

          <div className="status-list">

            <div className="status-row">

              <span
                className="status-dot"
                style={{
                  backgroundColor: "#24d47b",
                }}
              />

              <span className="status-label">
                Completed
              </span>

              <strong className="status-value">
                61
              </strong>

            </div>


            <div className="status-row">

              <span
                className="status-dot"
                style={{
                  backgroundColor: "#4353e8",
                }}
              />

              <span className="status-label">
                In Progress
              </span>

              <strong className="status-value">
                18
              </strong>

            </div>


            <div className="status-row">

              <span
                className="status-dot"
                style={{
                  backgroundColor: "#d8d8d8",
                }}
              />

              <span className="status-label">
                To Do
              </span>

              <strong className="status-value">
                7
              </strong>

            </div>

          </div>

        </div>

      </section>


      {/* DOWNLOAD HISTORY */}
      <section className="card download-card">

        <h2>Download History</h2>

        <div className="download-list">

          {downloads.map((file) => (

            <div
              className="download-row"
              key={file.name}
            >

              <div className="file-left">

                <div className="file-icon">

                  <FileText
                    size={20}
                    strokeWidth={2}
                  />

                </div>

                <div>

                  <div className="file-name">
                    {file.name}
                  </div>

                  <div className="file-meta">
                    {file.date} • {file.size}
                  </div>

                </div>

              </div>


              <button
                className="download-button"
                type="button"
              >

                <Download
                  size={15}
                  strokeWidth={2.5}
                />

                Download

              </button>

            </div>

          ))}

        </div>

      </section>


      {/* PAGE STYLE */}
      <style jsx>{`

        .reports-page {
          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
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

          background:
            conic-gradient(
              #24d47b 0deg 232deg,
              #4353e8 232deg 299deg,
              #d8d8d8 299deg 360deg
            );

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

          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .chart-row {
            grid-template-columns: 1fr;
          }

        }


        @media (max-width: 650px) {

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

      `}</style>

    </div>
  );
}