"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import { DEFAULT_USER_SETTINGS, mergeUserSettings } from "@/app/lib/settings";
import {
  DEFAULT_TIMEZONE,
  PROFILE_TIMEZONES,
  resolveIanaTimeZone,
} from "@/app/lib/auth";
import { api } from "@/app/lib/api";
import type { LanguagePreference, ThemePreference, TimeFormatPreference, UserSettings } from "@/app/types";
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
} from "lucide-react";

type SettingsTab = "general" | "notifications" | "integrations" | "security";

const TIMEZONE_LABELS: Record<string, string> = {
  "Asia/Bangkok": "Indochina Time (UTC+7) — Bangkok",
  "America/New_York": "Eastern Time (UTC-5)",
  "America/Los_Angeles": "Pacific Time (UTC-8)",
  "Europe/Berlin": "Central European Time (UTC+1)",
  "Asia/Ho_Chi_Minh": "Indochina Time (UTC+7) — Ho Chi Minh",
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [isSaving, setIsSaving] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState("");

  const { setTheme } = useTheme();
  const { user, ready, logout, updateSettings, updateProfile, applyUser } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const [selectedTheme, setSelectedTheme] = useState<ThemePreference>("light");
  const [general, setGeneral] = useState({
    language: "en" as LanguagePreference,
    timeFormat: "12h" as TimeFormatPreference,
    timezone: DEFAULT_TIMEZONE,
  });
  const [notifications, setNotifications] = useState(DEFAULT_USER_SETTINGS.notifications);
  const [integrations, setIntegrations] = useState(DEFAULT_USER_SETTINGS.integrations);
  const [twoFactor, setTwoFactor] = useState(DEFAULT_USER_SETTINGS.twoFactor);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    const settings = mergeUserSettings(user.settings);
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setSelectedTheme(settings.theme);
      setGeneral({
        language: settings.language,
        timeFormat: settings.timeFormat,
        timezone: resolveIanaTimeZone(user.timezone),
      });
      setNotifications(settings.notifications);
      setIntegrations(settings.integrations);
      setTwoFactor(settings.twoFactor);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, user, router]);

  const applyTheme = (next: ThemePreference) => {
    setSelectedTheme(next);
    setTheme(next);
    setError("");
    if (user) {
      updateSettings({
        ...mergeUserSettings(user.settings),
        theme: next,
      });
    }
  };

  const applyLanguage = (language: LanguagePreference) => {
    setGeneral((current) => ({ ...current, language }));
    setError("");
    if (user) {
      updateSettings({
        ...mergeUserSettings(user.settings),
        language,
      });
    }
  };

  const connectIntegration = (
    key: keyof typeof integrations,
    label: string
  ) => {
    if (integrations[key]) {
      showToast(
        general.language === "th"
          ? `${label} เชื่อมต่ออยู่แล้ว`
          : `${label} is already connected`
      );
      return;
    }
    const next = { ...integrations, [key]: true };
    setIntegrations(next);
    if (user) {
      updateSettings({
        ...mergeUserSettings(user.settings),
        integrations: next,
      });
    }
    showToast(
      general.language === "th"
        ? `เชื่อมต่อ ${label} สำเร็จ`
        : `${label} connected successfully`
    );
  };

  const currentSettings = (): UserSettings =>
    mergeUserSettings({
      theme: selectedTheme,
      language: general.language,
      timeFormat: general.timeFormat,
      notifications,
      integrations,
      twoFactor,
    });

  const handleSave = async () => {
    if (isSaving || !user) return;
    setIsSaving(true);
    setError("");
    try {
      const payload = currentSettings();
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        error?: string;
        settings?: UserSettings;
      };
      if (!response.ok || !data.settings) {
        const message = data.error || "Could not save settings. Please try again.";
        setError(message);
        showToast(message, "error");
        return;
      }
      const persistError = updateSettings(data.settings);
      if (persistError) {
        setError(persistError);
        showToast(persistError, "error");
        return;
      }
      const profileResult = await api.patchProfile({
        first_name: user.firstName,
        last_name: user.lastName,
        job_title: user.jobTitle ?? "",
        timezone: general.timezone,
      });
      if (!profileResult.ok || !profileResult.data) {
        const message =
          profileResult.message || "Could not save timezone. Please try again.";
        setError(message);
        showToast(message, "error");
        return;
      }
      applyUser(profileResult.data);
      const profileError = updateProfile({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        jobTitle: user.jobTitle ?? "",
        timezone: general.timezone,
      });
      if (profileError) {
        setError(profileError);
        showToast(profileError, "error");
        return;
      }
      setTheme(data.settings.theme);
      document.documentElement.lang =
        data.settings.language === "th" ? "th" : "en";
      showToast("Settings saved successfully");
    } catch {
      const message = "Could not save settings. Please try again.";
      setError(message);
      showToast(message, "error");
    } finally {
      setIsSaving(false);
    }
  };

  if (!mounted) return null;

  const activeTheme = selectedTheme;

  return (
    <div className="settings-container">
      {/* PAGE HEADER */}
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your app preferences, integrations, and workspace settings</p>
        </div>
        <div className="header-actions">
          {error ? <p className="save-error">{error}</p> : null}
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
                    className={`theme-card ${activeTheme === "light" ? "selected" : ""}`}
                    onClick={() => applyTheme("light")}
                  >
                    <div className="icon-circle">
                      <Sun size={18} />
                    </div>
                    <span>Light</span>
                  </button>

                  <button
                    type="button"
                    className={`theme-card ${activeTheme === "dark" ? "selected" : ""}`}
                    onClick={() => applyTheme("dark")}
                  >
                    <div className="icon-circle">
                      <Moon size={18} />
                    </div>
                    <span>Dark</span>
                  </button>

                  <button
                    type="button"
                    className={`theme-card ${activeTheme === "system" ? "selected" : ""}`}
                    onClick={() => applyTheme("system")}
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
                  onChange={(e) =>
                    applyLanguage(e.target.value as LanguagePreference)
                  }
                >
                  <option value="en">English (US)</option>
                  <option value="th">Thai (ไทย)</option>
                </select>
              </div>

              {/* Time Format */}
              <div className="form-group">
                <label>Time Format</label>
                <select
                  value={general.timeFormat}
                  onChange={(e) =>
                    setGeneral({
                      ...general,
                      timeFormat: e.target.value as TimeFormatPreference,
                    })
                  }
                >
                  <option value="12h">12-hour (1:00 PM)</option>
                  <option value="24h">24-hour (13:00)</option>
                </select>
              </div>

              <div className="form-group full-width">
                <label htmlFor="settings-timezone">Timezone</label>
                <select
                  id="settings-timezone"
                  value={general.timezone}
                  onChange={(event) =>
                    setGeneral({
                      ...general,
                      timezone: resolveIanaTimeZone(event.target.value),
                    })
                  }
                >
                  {PROFILE_TIMEZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {TIMEZONE_LABELS[zone] ?? zone}
                    </option>
                  ))}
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
                    connectIntegration("googleCalendar", "Google Calendar")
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
                  onClick={() => connectIntegration("slack", "Slack")}
                >
                  {integrations.slack ? "Manage Sync" : "Connect"}
                </button>
              </div>

              <div className="integration-card">
                <div className="int-header">
                  <div className="app-icon-box bg-dark">
                    <FileText size={20} className="text-[var(--mf-text)]" />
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
                  onClick={() => connectIntegration("notion", "Notion")}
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
                <button type="button" className="btn-danger" onClick={() => {
                  logout();
                  router.push("/login");
                }}>
                  <Trash2 size={14} /> Delete Account
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SCOPED STYLES */}
      <style jsx>{`
        .settings-container {
          width: 100%;
          max-width: none;
          margin: 0;
          padding-bottom: 48px;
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
          color: var(--mf-text);
          margin: 0 0 6px 0;
          letter-spacing: -0.5px;
        }

        .page-header p {
          font-size: 14px;
          color: var(--mf-muted);
          margin: 0;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .save-error {
          margin: 0;
          font-size: 13px;
          font-weight: 500;
          color: #dc2626;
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
          border-bottom: 1px solid var(--mf-border);
          margin-bottom: 28px;
        }

        .tab-btn {
          background: transparent;
          border: none;
          padding: 12px 4px;
          font-size: 14px;
          font-weight: 500;
          color: var(--mf-muted);
          cursor: pointer;
          position: relative;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: color 200ms ease;
        }

        .tab-btn:hover {
          color: var(--mf-text);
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
          background: var(--mf-card);
          border: 1px solid var(--mf-border);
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
          color: var(--mf-text);
          margin: 0 0 6px 0;
        }

        .section-header p {
          font-size: 13px;
          color: var(--mf-muted);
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
          color: var(--mf-text);
        }

        .form-group select {
          height: 44px;
          border: 1px solid var(--mf-border);
          border-radius: 12px;
          padding: 0 14px;
          font-size: 14px;
          color: var(--mf-text);
          background: var(--mf-card);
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
          border: 2px solid var(--mf-border);
          border-radius: 12px;
          background: var(--mf-card);
          color: var(--mf-muted);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 200ms ease;
        }

        .theme-card:hover {
          border-color: #94a3b8;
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
          background-color: var(--mf-subtle);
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
          color: var(--mf-text);
        }

        .toggle-desc {
          font-size: 13px;
          color: var(--mf-muted);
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
          background-color: var(--mf-subtle);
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
          border: 1px solid var(--mf-border);
          border-radius: 16px;
          padding: 20px;
          background: var(--mf-card);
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
          background-color: var(--mf-subtle);
          color: var(--mf-muted);
        }

        .status-badge.active {
          background-color: #dcfce7;
          color: #15803d;
        }

        .integration-card h4 {
          font-size: 15px;
          font-weight: 600;
          color: var(--mf-text);
          margin: 0 0 6px 0;
        }

        .integration-card p {
          font-size: 13px;
          color: var(--mf-muted);
          margin: 0 0 16px 0;
          line-height: 1.4;
        }

        .btn-connect {
          width: 100%;
          padding: 8px 0;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          border: 1px solid var(--mf-border);
          background-color: var(--mf-card);
          color: var(--mf-text);
          cursor: pointer;
        }

        .security-wrapper {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .divider {
          height: 1px;
          background-color: var(--mf-border);
          margin: 24px 0;
        }

        .session-header-row h4 {
          font-size: 14px;
          font-weight: 700;
          color: var(--mf-text);
          margin: 0 0 4px 0;
        }

        .session-header-row p {
          font-size: 13px;
          color: var(--mf-muted);
          margin: 0 0 16px 0;
        }

        .session-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
          background-color: var(--mf-subtle);
          border-radius: 12px;
        }

        .session-info {
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--mf-text);
        }

        .session-info strong {
          display: block;
          font-size: 13px;
          color: var(--mf-text);
          margin-bottom: 2px;
        }

        .session-info span {
          display: block;
          font-size: 12px;
          color: var(--mf-muted);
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

        @media (max-width: 900px) {
          .page-header {
            flex-direction: column;
            gap: 16px;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .form-group.full-width {
            grid-column: span 1;
          }

          .theme-options {
            flex-direction: column;
          }

          .danger-action {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }
        }

        @media (max-width: 640px) {
          .tabs-bar {
            gap: 12px;
            overflow-x: auto;
          }

          .tab-btn {
            white-space: nowrap;
          }
        }

        :global(html.dark) .bg-blue {
          background-color: rgb(37 99 235 / 0.18);
        }

        :global(html.dark) .bg-purple {
          background-color: rgb(168 85 247 / 0.18);
        }

        :global(html.dark) .bg-dark {
          background-color: var(--mf-subtle);
        }

        :global(html.dark) .status-badge.active {
          background-color: rgb(22 163 74 / 0.22);
          color: #86efac;
        }
      `}</style>
    </div>
  );
}