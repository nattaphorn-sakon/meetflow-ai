"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import {
  Globe,
  Bell,
  Sliders,
  ShieldCheck,
  Calendar,
  MessageSquare,
  FileText,
  Sun,
  Moon,
  Laptop,
  Loader2,
  AlertTriangle,
  Trash2,
  Smartphone,
  CheckCircle2,
} from "lucide-react";

type SettingsTab = "general" | "notifications" | "integrations" | "security";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [isSaving, setIsSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [mounted, setMounted] = useState(false);

  // ดึงระบบ Theme จาก next-themes
  const { theme, setTheme } = useTheme();

  // ป้องกัน Mismatch ระหว่าง Server-side และ Client-side Render
  useEffect(() => {
    setMounted(true);
  }, []);

  // Form States
  const [general, setGeneral] = useState({
    language: "English (US)",
    timeFormat: "12h",
  });

  const [notifications, setNotifications] = useState({
    emailMeetings: true,
    emailSummary: true,
    desktopAlerts: false,
  });

  const [integrations, setIntegrations] = useState({
    googleCalendar: true,
    zoom: false,
    slack: true,
    notion: false,
  });

  const [twoFactor, setTwoFactor] = useState(true);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }, 800);
  };

  if (!mounted) return null;

  return (
    <div className="settings-container">
      {/* PAGE HEADER */}
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your app preferences, integrations, and workspace settings</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className={`btn-save ${isSaving ? "loading" : ""}`}
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 size={16} className="spin" /> Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </button>
        </div>
      </div>

      {/* TABS NAVIGATION */}
      <div className="tabs-bar">
        {(
          [
            { id: "general", label: "General", icon: Sliders },
            { id: "notifications", label: "Notifications", icon: Bell },
            { id: "integrations", label: "Integrations", icon: Globe },
            { id: "security", label: "Security", icon: ShieldCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}
      <div className="tab-content fade-in" key={activeTab}>
        {/* TAB 1: GENERAL */}
        {activeTab === "general" && (
          <div className="card-section">
            <div className="section-header">
              <h3>General Preferences</h3>
              <p>Customize how MeetFlow looks and behaves for you.</p>
            </div>

            <div className="form-grid">
              {/* Theme Selector */}
              <div className="form-group full-width">
                <label>Interface Theme</label>
                <div className="theme-options">
                  <button
                    type="button"
                    className={`theme-card ${theme === "light" ? "selected" : ""}`}
                    onClick={() => setTheme("light")}
                  >
                    <div className="icon-circle">
                      <Sun size={18} />
                    </div>
                    <span>Light</span>
                  </button>

                  <button
                    type="button"
                    className={`theme-card ${theme === "dark" ? "selected" : ""}`}
                    onClick={() => setTheme("dark")}
                  >
                    <div className="icon-circle">
                      <Moon size={18} />
                    </div>
                    <span>Dark</span>
                  </button>

                  <button
                    type="button"
                    className={`theme-card ${theme === "system" ? "selected" : ""}`}
                    onClick={() => setTheme("system")}
                  >
                    <div className="icon-circle">
                      <Laptop size={18} />
                    </div>
                    <span>System</span>
                  </button>
                </div>
              </div>

              {/* Language */}
              <div className="form-group">
                <label>Language</label>
                <select
                  value={general.language}
                  onChange={(e) => setGeneral({ ...general, language: e.target.value })}
                >
                  <option value="English (US)">English (US)</option>
                  <option value="Thai (ไทย)">Thai (ไทย)</option>
                  <option value="Japanese (日本語)">Japanese (日本語)</option>
                </select>
              </div>

              {/* Time Format */}
              <div className="form-group">
                <label>Time Format</label>
                <select
                  value={general.timeFormat}
                  onChange={(e) => setGeneral({ ...general, timeFormat: e.target.value })}
                >
                  <option value="12h">12-hour (1:00 PM)</option>
                  <option value="24h">24-hour (13:00)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: NOTIFICATIONS */}
        {activeTab === "notifications" && (
          <div className="card-section">
            <div className="section-header">
              <h3>Notification Preferences</h3>
              <p>Choose when and how you want to be notified.</p>
            </div>

            <div className="toggle-list">
              <div className="toggle-item">
                <div className="toggle-info">
                  <span className="toggle-title">Meeting Invite Emails</span>
                  <span className="toggle-desc">
                    Receive email notifications when invited to new meetings.
                  </span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={notifications.emailMeetings}
                    onChange={(e) =>
                      setNotifications({ ...notifications, emailMeetings: e.target.checked })
                    }
                  />
                  <span className="slider round"></span>
                </label>
              </div>

              <div className="toggle-item">
                <div className="toggle-info">
                  <span className="toggle-title">AI Meeting Summary Digest</span>
                  <span className="toggle-desc">
                    Get automatic AI action item summaries delivered after meetings.
                  </span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={notifications.emailSummary}
                    onChange={(e) =>
                      setNotifications({ ...notifications, emailSummary: e.target.checked })
                    }
                  />
                  <span className="slider round"></span>
                </label>
              </div>

              <div className="toggle-item">
                <div className="toggle-info">
                  <span className="toggle-title">Desktop Push Notifications</span>
                  <span className="toggle-desc">Show pop-up reminders on your screen.</span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={notifications.desktopAlerts}
                    onChange={(e) =>
                      setNotifications({ ...notifications, desktopAlerts: e.target.checked })
                    }
                  />
                  <span className="slider round"></span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: INTEGRATIONS */}
        {activeTab === "integrations" && (
          <div className="card-section">
            <div className="section-header">
              <h3>Connected Apps & Tools</h3>
              <p>Sync your workflow tools with MeetFlow to automate tasks.</p>
            </div>

            <div className="integration-grid">
              <div className="integration-card">
                <div className="int-header">
                  <div className="app-icon-box bg-blue">
                    <Calendar size={20} color="#2563eb" />
                  </div>
                  <span
                    className={`status-badge ${
                      integrations.googleCalendar ? "active" : ""
                    }`}
                  >
                    {integrations.googleCalendar ? "Connected" : "Disconnected"}
                  </span>
                </div>
                <h4>Google Calendar</h4>
                <p>Sync meetings, auto-generate Meet links.</p>
                <button
                  type="button"
                  className={`btn-connect ${
                    integrations.googleCalendar ? "connected" : ""
                  }`}
                  onClick={() =>
                    setIntegrations({
                      ...integrations,
                      googleCalendar: !integrations.googleCalendar,
                    })
                  }
                >
                  {integrations.googleCalendar ? "Manage Sync" : "Connect"}
                </button>
              </div>

              <div className="integration-card">
                <div className="int-header">
                  <div className="app-icon-box bg-purple">
                    <MessageSquare size={20} color="#9333ea" />
                  </div>
                  <span className={`status-badge ${integrations.slack ? "active" : ""}`}>
                    {integrations.slack ? "Connected" : "Disconnected"}
                  </span>
                </div>
                <h4>Slack</h4>
                <p>Post AI summaries into Slack channels.</p>
                <button
                  type="button"
                  className={`btn-connect ${integrations.slack ? "connected" : ""}`}
                  onClick={() =>
                    setIntegrations({ ...integrations, slack: !integrations.slack })
                  }
                >
                  {integrations.slack ? "Manage Sync" : "Connect"}
                </button>
              </div>

              <div className="integration-card">
                <div className="int-header">
                  <div className="app-icon-box bg-dark">
                    <FileText size={20} color="#111827" />
                  </div>
                  <span className={`status-badge ${integrations.notion ? "active" : ""}`}>
                    {integrations.notion ? "Connected" : "Disconnected"}
                  </span>
                </div>
                <h4>Notion</h4>
                <p>Export meeting notes to databases.</p>
                <button
                  type="button"
                  className={`btn-connect ${integrations.notion ? "connected" : ""}`}
                  onClick={() =>
                    setIntegrations({ ...integrations, notion: !integrations.notion })
                  }
                >
                  {integrations.notion ? "Manage Sync" : "Connect"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SECURITY */}
        {activeTab === "security" && (
          <div className="security-wrapper">
            <div className="card-section">
              <div className="section-header">
                <h3>Security & Authentication</h3>
                <p>Keep your account safe with extra verification steps.</p>
              </div>

              <div className="toggle-list">
                <div className="toggle-item">
                  <div className="toggle-info">
                    <span className="toggle-title">Two-Factor Authentication (2FA)</span>
                    <span className="toggle-desc">
                      Require an extra security code when logging in.
                    </span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={twoFactor}
                      onChange={(e) => setTwoFactor(e.target.checked)}
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>

              <div className="divider" />

              <div className="session-header-row">
                <h4>Active Sessions</h4>
                <p>Devices currently logged into your account.</p>
              </div>
              <div className="session-item">
                <div className="session-info">
                  <Smartphone size={18} />
                  <div>
                    <strong>iPhone 14 Pro • Bangkok</strong>
                    <span>MeetFlow iOS App • Active now</span>
                  </div>
                </div>
                <span className="badge-green">Current</span>
              </div>
            </div>

            {/* DANGER ZONE */}
            <div className="card-section danger-zone">
              <div className="danger-header">
                <AlertTriangle size={20} color="#dc2626" />
                <h3>Danger Zone</h3>
              </div>
              <p>Irreversible and destructive actions for your account.</p>
              <div className="danger-action">
                <div>
                  <strong>Delete Account</strong>
                  <span>Permanently remove your account and all data.</span>
                </div>
                <button type="button" className="btn-danger">
                  <Trash2 size={14} /> Delete Account
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* TOAST NOTIFICATION */}
      <div className={`toast-notification ${showToast ? "show" : ""}`}>
        <CheckCircle2 size={18} color="#10b981" />
        <span>Settings saved successfully!</span>
      </div>

      {/* GLOBAL THEME STYLES */}
      <style jsx global>{`
        :root {
          --bg-primary: #f9fafb;
          --bg-card: #ffffff;
          --bg-subtle: #f3f4f6;
          --text-main: #111827;
          --text-muted: #6b7280;
          --border-color: #e5e7eb;
          --border-hover: #d1d5db;
        }

        html.dark {
          --bg-primary: #0f172a;
          --bg-card: #1e293b;
          --bg-subtle: #334155;
          --text-main: #f8fafc;
          --text-muted: #94a3b8;
          --border-color: #334155;
          --border-hover: #475569;
        }

        body {
          background-color: var(--bg-primary);
          color: var(--text-main);
          transition: background-color 0.25s ease, color 0.25s ease;
        }
      `}</style>

      {/* SCOPED STYLES */}
      <style jsx>{`
        .settings-container {
          max-width: 860px;
          margin: 0 auto;
          padding-bottom: 60px;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 28px;
        }

        .page-header h1 {
          font-size: 24px;
          font-weight: 700;
          color: var(--text-main);
          margin: 0 0 6px 0;
          letter-spacing: -0.5px;
        }

        .page-header p {
          font-size: 14px;
          color: var(--text-muted);
          margin: 0;
        }

        .btn-save {
          background-color: #3b52f6;
          color: #ffffff;
          border: none;
          padding: 10px 20px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: all 200ms ease;
          box-shadow: 0 2px 10px rgba(59, 82, 246, 0.2);
        }

        .btn-save:hover:not(:disabled) {
          background-color: #2563eb;
          transform: translateY(-1px);
        }

        .btn-save:disabled {
          background-color: #93c5fd;
          cursor: not-allowed;
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          100% {
            transform: rotate(360deg);
          }
        }

        .tabs-bar {
          display: flex;
          gap: 24px;
          border-bottom: 1px solid var(--border-color);
          margin-bottom: 28px;
        }

        .tab-btn {
          background: transparent;
          border: none;
          padding: 12px 4px;
          font-size: 14px;
          font-weight: 500;
          color: var(--text-muted);
          cursor: pointer;
          position: relative;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: color 200ms ease;
        }

        .tab-btn:hover {
          color: var(--text-main);
        }

        .tab-btn.active {
          color: #3b52f6;
          font-weight: 600;
        }

        .tab-btn.active::after {
          content: "";
          position: absolute;
          bottom: -1px;
          left: 0;
          right: 0;
          height: 2px;
          background-color: #3b52f6;
          border-radius: 2px 2px 0 0;
        }

        .fade-in {
          animation: fadeIn 0.3s ease-in-out;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .card-section {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: 16px;
          padding: 28px;
          transition: background-color 0.25s, border-color 0.25s;
        }

        .section-header {
          margin-bottom: 24px;
        }

        .section-header h3 {
          font-size: 16px;
          font-weight: 700;
          color: var(--text-main);
          margin: 0 0 6px 0;
        }

        .section-header p {
          font-size: 13px;
          color: var(--text-muted);
          margin: 0;
        }

        .form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .form-group.full-width {
          grid-column: span 2;
        }

        .form-group label {
          font-size: 13px;
          font-weight: 600;
          color: var(--text-main);
        }

        .form-group select {
          height: 44px;
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 0 14px;
          font-size: 14px;
          color: var(--text-main);
          background: var(--bg-card);
          outline: none;
          cursor: pointer;
          transition: all 200ms ease;
          appearance: none;
          background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
          background-repeat: no-repeat;
          background-position: right 14px center;
          background-size: 16px;
        }

        .form-group select:focus {
          border-color: #3b52f6;
        }

        .theme-options {
          display: flex;
          gap: 16px;
        }

        .theme-card {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 16px;
          border: 2px solid var(--border-color);
          border-radius: 12px;
          background: var(--bg-card);
          color: var(--text-muted);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 200ms ease;
        }

        .theme-card:hover {
          border-color: var(--border-hover);
        }

        .theme-card.selected {
          border-color: #3b52f6;
          background-color: rgba(59, 82, 246, 0.08);
          color: #3b52f6;
          font-weight: 600;
        }

        .icon-circle {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background-color: var(--bg-subtle);
          display: flex;
          align-items: center;
          justify-content: center;
          color: inherit;
        }

        .theme-card.selected .icon-circle {
          background-color: #3b52f6;
          color: #ffffff;
        }

        .toggle-list {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .toggle-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .toggle-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .toggle-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-main);
        }

        .toggle-desc {
          font-size: 13px;
          color: var(--text-muted);
        }

        .switch {
          position: relative;
          display: inline-block;
          width: 44px;
          height: 24px;
        }

        .switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }

        .slider {
          position: absolute;
          cursor: pointer;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: var(--bg-subtle);
          transition: 0.3s;
        }

        .slider:before {
          position: absolute;
          content: "";
          height: 18px;
          width: 18px;
          left: 3px;
          bottom: 3px;
          background-color: white;
          transition: 0.3s;
        }

        input:checked + .slider {
          background-color: #3b52f6;
        }

        input:checked + .slider:before {
          transform: translateX(20px);
        }

        .slider.round {
          border-radius: 24px;
        }

        .slider.round:before {
          border-radius: 50%;
        }

        .integration-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 16px;
        }

        .integration-card {
          border: 1px solid var(--border-color);
          border-radius: 16px;
          padding: 20px;
          background: var(--bg-card);
        }

        .int-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
        }

        .app-icon-box {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .bg-blue {
          background-color: #eff6ff;
        }
        .bg-purple {
          background-color: #faf5ff;
        }
        .bg-dark {
          background-color: #f3f4f6;
        }

        .status-badge {
          font-size: 11px;
          font-weight: 600;
          padding: 4px 8px;
          border-radius: 12px;
          background-color: var(--bg-subtle);
          color: var(--text-muted);
        }

        .status-badge.active {
          background-color: #dcfce7;
          color: #15803d;
        }

        .integration-card h4 {
          font-size: 15px;
          font-weight: 600;
          color: var(--text-main);
          margin: 0 0 6px 0;
        }

        .integration-card p {
          font-size: 13px;
          color: var(--text-muted);
          margin: 0 0 16px 0;
          line-height: 1.4;
        }

        .btn-connect {
          width: 100%;
          padding: 8px 0;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          border: 1px solid var(--border-color);
          background-color: var(--bg-card);
          color: var(--text-main);
          cursor: pointer;
        }

        .security-wrapper {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .divider {
          height: 1px;
          background-color: var(--border-color);
          margin: 24px 0;
        }

        .session-header-row h4 {
          font-size: 14px;
          font-weight: 700;
          color: var(--text-main);
          margin: 0 0 4px 0;
        }

        .session-header-row p {
          font-size: 13px;
          color: var(--text-muted);
          margin: 0 0 16px 0;
        }

        .session-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
          background-color: var(--bg-subtle);
          border-radius: 12px;
        }

        .session-info {
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--text-main);
        }

        .session-info strong {
          display: block;
          font-size: 13px;
          color: var(--text-main);
          margin-bottom: 2px;
        }

        .session-info span {
          display: block;
          font-size: 12px;
          color: var(--text-muted);
        }

        .badge-green {
          font-size: 11px;
          font-weight: 600;
          color: #10b981;
          background-color: #d1fae5;
          padding: 4px 10px;
          border-radius: 12px;
        }

        .danger-zone {
          border: 1px solid #fca5a5;
          background-color: rgba(254, 242, 242, 0.4);
        }

        .danger-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }

        .danger-header h3 {
          font-size: 16px;
          font-weight: 700;
          color: #b91c1c;
          margin: 0;
        }

        .danger-zone > p {
          font-size: 13px;
          color: #991b1b;
          margin: 0 0 20px 0;
        }

        .danger-action {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-top: 16px;
          border-top: 1px solid #fecaca;
        }

        .danger-action strong {
          display: block;
          font-size: 14px;
          color: #7f1d1d;
          margin-bottom: 2px;
        }

        .danger-action span {
          font-size: 12px;
          color: #991b1b;
        }

        .btn-danger {
          background-color: #dc2626;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .toast-notification {
          position: fixed;
          bottom: 30px;
          right: 30px;
          background-color: var(--bg-card);
          border: 1px solid var(--border-color);
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
          padding: 14px 20px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 12px;
          transform: translateY(100px);
          opacity: 0;
          transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
          z-index: 1000;
        }

        .toast-notification.show {
          transform: translateY(0);
          opacity: 1;
        }

        .toast-notification span {
          font-size: 14px;
          font-weight: 600;
          color: var(--text-main);
        }
      `}</style>
    </div>
  );
}