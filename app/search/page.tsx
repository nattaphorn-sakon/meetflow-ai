"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Clock,
  Folder,
  Video,
  CheckSquare,
  ArrowRight,
} from "lucide-react";
import { useApp } from "@/app/context/AppContext";
import { api } from "@/app/lib/api";
import { workspaceNumericId } from "@/app/lib/workspace";

const RECENT_SEARCHES_KEY = "meetflow.recent-searches";

const categories = [
  {
    title: "All Projects",
    icon: Folder,
    iconClass: "blue",
    filterType: "Projects",
  },
  {
    title: "All Meetings",
    icon: Video,
    iconClass: "purple",
    filterType: "Meetings",
  },
  {
    title: "All Tasks",
    icon: CheckSquare,
    iconClass: "yellow",
    filterType: "Tasks",
  },
];

export default function SearchPage() {
  const router = useRouter();
  const { projects, meetings, tasks, directory, activeWorkspace } = useApp();
  const [activeTab, setActiveTab] = useState("All");
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") ?? "");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [serverHits, setServerHits] = useState<
    { type: "Projects" | "Meetings" | "Tasks"; title: string; href: string }[]
  >([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        setRecentSearches(
          parsed.filter((item): item is string => typeof item === "string").slice(0, 8)
        );
      }
    } catch {
      setRecentSearches([]);
    }
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setServerHits([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void api.search(q, workspaceNumericId(activeWorkspace)).then((result) => {
        if (!result.ok || !result.data) return;
        setServerHits([
          ...result.data.projects.map((item) => ({
            type: "Projects" as const,
            title: item.title,
            href: `/projects/${item.id}`,
          })),
          ...result.data.meetings.map((item) => ({
            type: "Meetings" as const,
            title: item.title,
            href: `/meetings/${item.id}`,
          })),
          ...result.data.tasks.map((item) => ({
            type: "Tasks" as const,
            title: item.title,
            href: `/tasks/${item.id}`,
          })),
        ]);
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery, activeWorkspace]);

  const results = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const projectHits = projects
      .filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(q))
      .map((item) => ({
        type: "Projects" as const,
        title: item.title,
        href: `/projects/${item.id}`,
      }));
    const meetingHits = meetings
      .filter((item) => `${item.title} ${item.project}`.toLowerCase().includes(q))
      .map((item) => ({
        type: "Meetings" as const,
        title: item.title,
        href: `/meetings/${item.id}`,
      }));
    const taskHits = tasks
      .filter((item) => `${item.title} ${item.assignee}`.toLowerCase().includes(q))
      .map((item) => ({
        type: "Tasks" as const,
        title: item.title,
        href: `/tasks/${item.id}`,
      }));
    const memberHits = directory
      .filter((item) => `${item.name} ${item.email}`.toLowerCase().includes(q))
      .map((item) => ({
        type: "Members" as const,
        title: item.name,
        href: "/workspace",
      }));
    return [...projectHits, ...meetingHits, ...taskHits, ...memberHits]
      .concat(serverHits)
      .filter((item, index, list) => list.findIndex((row) => row.href === item.href) === index)
      .filter((item) => activeTab === "All" || item.type === activeTab);
  }, [activeTab, directory, meetings, projects, searchQuery, serverHits, tasks]);

  const handleSearch = (term: string) => {
    const q = term.trim();
    setSearchQuery(q);
    if (!q) return;
    setRecentSearches((current) => {
      const next = [q, ...current.filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(
        0,
        8
      );
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="search-page">
      {/* PAGE HEADER */}
      <div className="page-header">
        <div>
          <h1>Search</h1>
          <p>Find projects, meetings, and tasks</p>
        </div>
      </div>

      {/* SEARCH INPUT BAR */}
      <div className="search-box">
        <Search className="search-icon" size={18} strokeWidth={2} />
        <input
          type="text"
          className="search-input"
          placeholder="Search projects, meetings, reports..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch(searchQuery)}
        />
      </div>

      {/* FILTER TABS */}
      <div className="filter-pills">
        {["All", "Projects", "Meetings", "Tasks"].map((tab) => (
          <button
            key={tab}
            className={`pill-btn ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
            type="button"
          >
            {tab}
          </button>
        ))}
      </div>

      {searchQuery.trim() && (
        <section className="card recent-card" style={{ marginBottom: 24 }}>
          <div className="recent-header">Results</div>
          <div className="recent-tags" style={{ flexDirection: "column", alignItems: "stretch" }}>
            {results.length === 0 && (
              <p style={{ color: "#6b7280", fontSize: 13 }}>No matching results.</p>
            )}
            {results.map((item) => (
              <button
                key={`${item.type}-${item.href}-${item.title}`}
                type="button"
                className="tag-pill"
                style={{ textAlign: "left" }}
                onClick={() => router.push(item.href)}
              >
                {item.type}: {item.title}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* RECENT SEARCHES CARD */}
      <section className="card recent-card">
        <div className="recent-header">
          <Clock size={16} strokeWidth={2} />
          <span>Recent searches</span>
        </div>

        <div className="recent-tags">
          {recentSearches.length === 0 ? (
            <p style={{ color: "#6b7280", fontSize: 13 }}>No recent searches.</p>
          ) : (
            recentSearches.map((term) => (
              <button
                key={term}
                className="tag-pill"
                onClick={() => handleSearch(term)}
                type="button"
              >
                {term}
              </button>
            ))
          )}
        </div>
      </section>

      {/* CATEGORY GRID CARDS */}
      <section className="category-grid">
        {categories.map((cat) => {
          const Icon = cat.icon;

          return (
            <div
              className="card category-card"
              key={cat.title}
              onClick={() => {
                if (cat.filterType === "Projects") {
                  router.push("/projects"); // ไปหน้า Projects
                } else if (cat.filterType === "Meetings") {
                  router.push("/meetings"); // ไปหน้า Meetings
                } else if (cat.filterType === "Tasks") {
                  router.push("/tasks"); // ไปหน้า Tasks
                } else {
                  setActiveTab(cat.filterType);
                }
              }}
            >
              <div className={`category-icon ${cat.iconClass}`}>
                <Icon size={20} strokeWidth={2} />
              </div>

              <div className="category-title">{cat.title}</div>
              <div className="category-count">
                {cat.filterType === "Projects"
                  ? `${projects.length} items`
                  : cat.filterType === "Meetings"
                    ? `${meetings.length} items`
                    : `${tasks.length} items`}
              </div>
            </div>
          );
        })}
      </section>

      {/* LINK TO REPORTS BANNER */}
      <section className="card reports-link-card">
        <div className="reports-link-content">
          <div>
            <h3>Looking for Analytics & Reports?</h3>
            <p>View meeting metrics, summaries, and performance history</p>
          </div>
          <button
            className="go-reports-btn"
            onClick={() => router.push("/reports")}
            type="button"
          >
            Go to Reports
            <ArrowRight size={15} strokeWidth={2.5} />
          </button>
        </div>
      </section>

      {/* PAGE STYLE (การแต่งสไตล์ทั้งหมดใช้ระบบเดียวกับ ReportsPage) */}
      <style jsx>{`
        .search-page {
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
           SEARCH INPUT BAR
        ========================== */
        .search-box {
          position: relative;
          width: 100%;
          max-width: 640px;
          margin-bottom: 16px;
        }

        :global(.search-icon) {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: #9ca3af;
        }

        .search-input {
          width: 100%;
          height: 44px;
          border: 1px solid #d9dde3;
          border-radius: 22px;
          padding: 0 16px 0 46px;
          font-size: 14px;
          color: #374151;
          background: #ffffff;
          outline: none;
          transition: border-color 180ms ease, box-shadow 180ms ease;
        }

        .search-input:focus {
          border-color: #4353e8;
          box-shadow: 0 0 0 3px rgba(67, 83, 232, 0.12);
        }

        .search-input::placeholder {
          color: #9ca3af;
        }

        /* =========================
           FILTER TABS
        ========================== */
        .filter-pills {
          display: flex;
          gap: 8px;
          margin-bottom: 24px;
        }

        .pill-btn {
          border: 1px solid #d9dde3;
          background: #ffffff;
          color: #4b5563;
          padding: 6px 18px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 150ms ease;
        }

        .pill-btn:hover {
          background: #f3f4f6;
        }

        .pill-btn.active {
          background: #4353e8;
          border-color: #4353e8;
          color: #ffffff;
        }

        /* =========================
           CARDS COMMON
        ========================== */
        .card {
          border: 1px solid #d9dde3;
          border-radius: 8px;
          background: #ffffff;
        }

        /* =========================
           RECENT SEARCHES
        ========================== */
        .recent-card {
          padding: 16px 20px;
          margin-bottom: 24px;
        }

        .recent-header {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #4b5563;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 12px;
        }

        .recent-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .tag-pill {
          border: none;
          background: #f3f4f6;
          color: #4b5563;
          padding: 6px 14px;
          border-radius: 16px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: background 150ms ease;
        }

        .tag-pill:hover {
          background: #e5e7eb;
          color: #111827;
        }

        /* =========================
           CATEGORY GRID
        ========================== */
        .category-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .category-card {
          padding: 18px 16px;
          cursor: pointer;
          transition: transform 180ms ease, box-shadow 180ms ease;
        }

        .category-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.06);
        }

        .category-icon {
          width: 39px;
          height: 39px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 12px;
        }

        .category-icon.blue {
          background: #dce8ff;
          color: #4353e8;
        }

        .category-icon.purple {
          background: #f1edff;
          color: #7548ff;
        }

        .category-icon.yellow {
          background: #e5dec4;
          color: #8c741c;
        }

        .category-title {
          font-size: 16px;
          font-weight: 750;
          color: #374151;
          line-height: 1.2;
        }

        .category-count {
          margin-top: 4px;
          color: #6b7280;
          font-size: 12px;
          font-weight: 500;
        }

        /* =========================
           REPORTS LINK BANNER
        ========================== */
        .reports-link-card {
          padding: 20px;
          background: linear-gradient(135deg, #ffffff 0%, #f9fafb 100%);
        }

        .reports-link-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .reports-link-content h3 {
          margin: 0;
          font-size: 15px;
          font-weight: 700;
          color: #374151;
        }

        .reports-link-content p {
          margin: 4px 0 0;
          font-size: 13px;
          color: #6b7280;
        }

        .go-reports-btn {
          border: none;
          background: #4353e8;
          color: #ffffff;
          border-radius: 18px;
          padding: 8px 16px;
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: opacity 150ms ease;
        }

        .go-reports-btn:hover {
          opacity: 0.9;
        }

        /* =========================
           RESPONSIVE
        ========================== */
        @media (max-width: 900px) {
          .category-grid {
            grid-template-columns: repeat(1, 1fr);
          }

          .reports-link-content {
            flex-direction: column;
            align-items: flex-start;
          }
        }

        :global(html.dark) .search-page {
          color: var(--mf-muted);
        }

        :global(html.dark) .page-header h1,
        :global(html.dark) .category-title,
        :global(html.dark) .reports-link-content h3 {
          color: var(--mf-text);
        }

        :global(html.dark) .page-header p,
        :global(html.dark) .category-count,
        :global(html.dark) .reports-link-content p,
        :global(html.dark) .recent-header {
          color: var(--mf-muted);
        }

        :global(html.dark) .search-page :global(.search-icon) {
          color: var(--mf-muted);
        }

        :global(html.dark) .search-input,
        :global(html.dark) .card,
        :global(html.dark) .pill-btn {
          background: var(--mf-card);
          border-color: var(--mf-border);
          color: var(--mf-text);
        }

        :global(html.dark) .search-input::placeholder {
          color: var(--mf-muted);
        }

        :global(html.dark) .pill-btn:hover {
          background: var(--mf-subtle);
        }

        :global(html.dark) .pill-btn.active {
          background: #4353e8;
          border-color: #4353e8;
          color: #ffffff;
        }

        :global(html.dark) .tag-pill {
          background: var(--mf-subtle);
          color: var(--mf-text);
        }

        :global(html.dark) .tag-pill:hover {
          background: #475569;
          color: var(--mf-text);
        }

        :global(html.dark) .reports-link-card {
          background: var(--mf-card);
        }
      `}</style>
    </div>
  );
}