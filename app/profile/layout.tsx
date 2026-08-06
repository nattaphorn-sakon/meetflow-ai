"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Zap,
  ChevronDown,
  LayoutDashboard,
  Building2,
  Folder,
  Video,
  CheckSquare,
  FilePlus,
  Search,
  Bell,
  Plus,
  Shield,
  User,
  Settings,
  HelpCircle,
} from "lucide-react";

const mainNavItems = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
  { name: "Workspace", icon: Building2, path: "/workspace" },
  { name: "Projects", icon: Folder, path: "/projects" },
  { name: "Meetings", icon: Video, path: "/meetings" },
  { name: "Tasks", icon: CheckSquare, path: "/tasks" },
  { name: "Reports", icon: FilePlus, path: "/reports" },
  { name: "Search", icon: Search, path: "/search" },
  { name: "Notifications", icon: Bell, path: "/notifications", badge: 3 },
];

const bottomNavItems = [
  { name: "Admin", icon: Shield, path: "/admin" },
  { name: "Profile", icon: User, path: "/profile" },
  { name: "Settings", icon: Settings, path: "/settings" },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  // ดึงชื่อหน้าปัจจุบันมาแสดงบน Header
  const getPageTitle = () => {
    if (pathname === "/profile") return "Profile";
    if (pathname === "/notifications") return "Notificationd";
    const nav = [...mainNavItems, ...bottomNavItems].find((i) => i.path === pathname);
    return nav ? nav.name : "Profile";
  };

  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, background: "#f8fafc", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" }}>
        <div className="app-container">
          
          {/* SIDEBAR */}
          <aside className="sidebar">
            <div className="sidebar-top">
              {/* BRAND */}
              <div className="brand" onClick={() => router.push("/")}>
                <div className="brand-icon">
                  <Zap size={18} fill="white" color="white" />
                </div>
                <span className="brand-name">MeetFlow</span>
                <span className="badge-ai">AI</span>
              </div>

              {/* WORKSPACE SELECTOR */}
              <div 
                className="workspace-selector"
                onClick={() => setWorkspaceOpen(!workspaceOpen)}
              >
                <div className="avatar-green">A</div>
                <span className="workspace-name">Acme Corp</span>
                <ChevronDown size={16} className="chevron" />
              </div>

              {/* MAIN NAVIGATION */}
              <nav className="nav-menu">
                {mainNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.path;

                  return (
                    <button
                      key={item.name}
                      className={`nav-item ${isActive ? "active" : ""}`}
                      onClick={() => router.push(item.path)}
                      type="button"
                    >
                      <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                      <span className="nav-text">{item.name}</span>
                      {item.badge && (
                        <span className="nav-badge">{item.badge}</span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* BOTTOM NAVIGATION & USER PROFILE */}
            <div className="sidebar-bottom-section">
              <nav className="nav-menu bottom-nav">
                {bottomNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.path || (pathname === "/" && item.path === "/profile");

                  return (
                    <button
                      key={item.name}
                      className={`nav-item ${isActive ? "active" : ""}`}
                      onClick={() => router.push(item.path)}
                      type="button"
                    >
                      <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                      <span className="nav-text">{item.name}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="user-profile" onClick={() => router.push("/profile")}>
                <div className="avatar-blue">SJ</div>
                <div className="user-info">
                  <span className="user-name">Sarah Johnson</span>
                  <span className="user-email">sarah@acme.com</span>
                </div>
              </div>
            </div>
          </aside>

          {/* MAIN CONTENT AREA */}
          <div className="main-wrapper">
            <header className="top-header">
              <div className="top-title">{getPageTitle()}</div>

              {/* HEADER RIGHT ACTIONS */}
              <div className="header-right">
                {/* QUICK SEARCH */}
                <div className="quick-search-box" onClick={() => router.push("/search")}>
                  <Search size={14} className="search-icon" />
                  <span className="search-placeholder">Quick search...</span>
                  <kbd className="cmd-k">⌘K</kbd>
                </div>

                {/* NEW MEETING BUTTON */}
                <button 
                  className="btn-new-meeting"
                  onClick={() => alert("Creating a new meeting...")}
                  type="button"
                >
                  <Plus size={16} strokeWidth={2.5} />
                  New Meeting
                </button>

                {/* NOTIFICATION BELL WITH RED DOT */}
                <button 
                  className="icon-btn-bell" 
                  onClick={() => router.push("/notifications")}
                  type="button"
                >
                  <Bell size={18} color="#4b5563" />
                  <span className="bell-dot" />
                </button>

                {/* USER AVATAR */}
                <div className="top-avatar" onClick={() => router.push("/profile")}>
                  SJ
                </div>
              </div>
            </header>

            <main className="content-body">
              {children}
            </main>

            {/* FLOATING HELP BUTTON BOTTOM RIGHT */}
            <button className="floating-help-btn" type="button" onClick={() => alert("Help & Support")}>
              <HelpCircle size={20} color="#6b7280" />
            </button>
          </div>

        </div>

        {/* LAYOUT GLOBAL STYLES */}
        <style jsx global>{`
          * { box-sizing: border-box; }
          
          .app-container {
            display: flex;
            min-height: 100vh;
            background-color: #f8fafc;
          }

          /* SIDEBAR */
          .sidebar {
            width: 240px;
            min-width: 240px;
            background-color: #ffffff;
            border-right: 1px solid #ebedf0;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 16px 12px;
            height: 100vh;
            position: sticky;
            top: 0;
            z-index: 10;
          }

          .brand {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 4px 8px 16px 8px;
            cursor: pointer;
          }

          .brand-icon {
            width: 32px;
            height: 32px;
            background-color: #3b52f6;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .brand-name {
            font-size: 18px;
            font-weight: 700;
            color: #111827;
            letter-spacing: -0.3px;
          }

          .badge-ai {
            background-color: #eff2fe;
            color: #3b52f6;
            font-size: 11px;
            font-weight: 700;
            padding: 2px 6px;
            border-radius: 6px;
            margin-left: 2px;
          }

          .workspace-selector {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 12px;
            background-color: #f4f5f7;
            border-radius: 12px;
            margin-bottom: 16px;
            cursor: pointer;
            transition: background 150ms ease;
          }

          .workspace-selector:hover {
            background-color: #eaecef;
          }

          .avatar-green {
            width: 26px;
            height: 26px;
            background-color: #70b911;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 13px;
          }

          .workspace-name {
            font-size: 14px;
            font-weight: 600;
            color: #1f2937;
            flex-grow: 1;
          }

          .chevron {
            color: #9ca3af;
          }

          .nav-menu {
            display: flex;
            flex-direction: column;
            gap: 2px;
          }

          .bottom-nav {
            margin-bottom: 12px;
          }

          .nav-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 9px 14px;
            border-radius: 18px;
            color: #555e6d;
            background: transparent;
            border: none;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            width: 100%;
            text-align: left;
            transition: all 150ms ease;
          }

          .nav-item:hover {
            background-color: #f4f5f7;
            color: #111827;
          }

          .nav-item.active {
            background-color: #e8f0fe;
            color: #3b52f6;
            font-weight: 600;
          }

          .nav-text {
            flex-grow: 1;
          }

          .nav-badge {
            background-color: #ef4444;
            color: #ffffff;
            font-size: 11px;
            font-weight: 700;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .user-profile {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 12px;
            background-color: #f4f5f7;
            border-radius: 24px;
            cursor: pointer;
          }

          .avatar-blue {
            width: 34px;
            height: 34px;
            background-color: #3b52f6;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 13px;
          }

          .user-info {
            display: flex;
            flex-direction: column;
            overflow: hidden;
          }

          .user-name {
            font-size: 13px;
            font-weight: 600;
            color: #111827;
            white-space: nowrap;
            text-overflow: ellipsis;
            overflow: hidden;
          }

          .user-email {
            font-size: 11px;
            color: #828a99;
            white-space: nowrap;
            text-overflow: ellipsis;
            overflow: hidden;
          }

          /* MAIN HEADER */
          .main-wrapper {
            flex-grow: 1;
            display: flex;
            flex-direction: column;
            min-width: 0;
            position: relative;
          }

          .top-header {
            height: 60px;
            background-color: #ffffff;
            border-bottom: 1px solid #ebedf0;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 32px;
          }

          .top-title {
            font-size: 15px;
            font-weight: 600;
            color: #111827;
          }

          .header-right {
            display: flex;
            align-items: center;
            gap: 12px;
          }

          /* QUICK SEARCH */
          .quick-search-box {
            display: flex;
            align-items: center;
            gap: 8px;
            background-color: #f4f5f7;
            border: 1px solid #e5e7eb;
            border-radius: 18px;
            padding: 6px 12px;
            width: 200px;
            cursor: pointer;
          }

          .quick-search-box .search-icon {
            color: #9ca3af;
          }

          .search-placeholder {
            font-size: 13px;
            color: #9ca3af;
            flex-grow: 1;
          }

          .cmd-k {
            background-color: #e5e7eb;
            color: #6b7280;
            font-size: 11px;
            font-weight: 600;
            padding: 1px 5px;
            border-radius: 4px;
            font-family: inherit;
          }

          .btn-new-meeting {
            background-color: #3b52f6;
            color: white;
            border: none;
            padding: 8px 18px;
            border-radius: 20px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 6px;
            transition: opacity 150ms ease;
          }

          .btn-new-meeting:hover {
            opacity: 0.9;
          }

          .icon-btn-bell {
            background: transparent;
            border: none;
            cursor: pointer;
            position: relative;
            padding: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .bell-dot {
            position: absolute;
            top: 6px;
            right: 6px;
            width: 7px;
            height: 7px;
            background-color: #ef4444;
            border-radius: 50%;
            border: 1px solid #ffffff;
          }

          .top-avatar {
            width: 32px;
            height: 32px;
            background-color: #3b52f6;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
          }

          .content-body {
            padding: 32px;
            flex-grow: 1;
          }

          .floating-help-btn {
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: #ffffff;
            border: 1px solid #e5e7eb;
            box-shadow: 0 2px 8px rgba(0,0,0,0.08);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: transform 150ms ease;
          }

          .floating-help-btn:hover {
            transform: scale(1.05);
          }
        `}</style>
      </body>
    </html>
  );
}