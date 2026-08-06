"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Clock,
  Folder,
  Video,
  CheckSquare,
  ArrowRight,
} from "lucide-react";

const recentSearches = ["Q4 Product", "Design System", "CI/CD pipeline"];

const categories = [
  {
    title: "All Projects",
    count: "24 items",
    icon: Folder,
    iconClass: "blue",
    filterType: "Projects",
  },
  {
    title: "All Meetings",
    count: "142 items",
    icon: Video,
    iconClass: "purple",
    filterType: "Meetings",
  },
  {
    title: "All Tasks",
    count: "88 items",
    icon: CheckSquare,
    iconClass: "yellow",
    filterType: "Tasks",
  },
];

export default function SearchPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // ฟังก์ชันเมื่อกดค้นหา หรือกด Recent Tag
  const handleSearch = (term: string) => {
    setSearchQuery(term);
    // หากค้นหาเกี่ยวกับ report ให้ส่งต่อไปยังหน้า /reports พร้อม query
    if (term.toLowerCase().includes("report") || term.toLowerCase().includes("summary")) {
      router.push(`/reports?search=${encodeURIComponent(term)}`);
    }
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

      {/* RECENT SEARCHES CARD */}
      <section className="card recent-card">
        <div className="recent-header">
          <Clock size={16} strokeWidth={2} />
          <span>Recent searches</span>
        </div>

        <div className="recent-tags">
          {recentSearches.map((term) => (
            <button
              key={term}
              className="tag-pill"
              onClick={() => handleSearch(term)}
              type="button"
            >
              {term}
            </button>
          ))}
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
              <div className="category-count">{cat.count}</div>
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
      `}</style>
    </div>
  );
}