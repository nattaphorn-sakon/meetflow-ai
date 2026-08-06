"use client";

import { useState } from "react";
import { Camera, Crown } from "lucide-react";

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState<"Personal" | "Password" | "Notifications">("Personal");

  // State เก็บข้อมูลฟอร์ม
  const [formData, setFormData] = useState({
    firstName: "Sarah",
    lastName: "Johnson",
    email: "sarah@acme.com",
    jobTitle: "Product Manager",
    timezone: "Eastern Time (UTC-5)",
  });

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    alert("Profile settings saved successfully!");
  };

  return (
    <div className="profile-container">
      {/* PAGE TITLE & SUBTITLE */}
      <div className="page-header">
        <h1>Profile Settings</h1>
        <p>Manage your account and preferences</p>
      </div>

      {/* USER BANNER CARD */}
      <div className="profile-card">
        <div className="avatar-wrapper">
          <div className="profile-avatar">SJ</div>
          <button className="camera-btn" type="button" onClick={() => alert("Upload new avatar")}>
            <Camera size={13} color="#ffffff" />
          </button>
        </div>

        <div className="user-details">
          <h2>Sarah Johnson</h2>
          <p className="email-sub">
            sarah@acme.com <span className="dot">•</span> Product Manager
          </p>

          <div className="badges-row">
            <span className="badge owner-badge">
              <Crown size={12} fill="#d97706" color="#d97706" />
              Owner
            </span>
            <span className="badge plan-badge">
              Business Plan
            </span>
          </div>
        </div>
      </div>

      {/* TABS NAVIGATION */}
      <div className="tabs-bar">
        {(["Personal", "Password", "Notifications"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-btn ${activeTab === tab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* TAB CONTENT: PERSONAL */}
      {activeTab === "Personal" && (
        <form className="form-card" onSubmit={handleSave}>
          {/* FIRST & LAST NAME ROW */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="firstName">First name</label>
              <input
                id="firstName"
                type="text"
                value={formData.firstName}
                onChange={(e) => handleChange("firstName", e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="lastName">Last name</label>
              <input
                id="lastName"
                type="text"
                value={formData.lastName}
                onChange={(e) => handleChange("lastName", e.target.value)}
              />
            </div>
          </div>

          {/* EMAIL ADDRESS */}
          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
          </div>

          {/* JOB TITLE */}
          <div className="form-group">
            <label htmlFor="jobTitle">Job title</label>
            <input
              id="jobTitle"
              type="text"
              value={formData.jobTitle}
              onChange={(e) => handleChange("jobTitle", e.target.value)}
            />
          </div>

          {/* TIMEZONE SELECT */}
          <div className="form-group">
            <label htmlFor="timezone">Timezone</label>
            <div className="select-wrapper">
              <select
                id="timezone"
                value={formData.timezone}
                onChange={(e) => handleChange("timezone", e.target.value)}
              >
                <option value="Eastern Time (UTC-5)">Eastern Time (UTC-5)</option>
                <option value="Pacific Time (UTC-8)">Pacific Time (UTC-8)</option>
                <option value="Central European Time (UTC+1)">Central European Time (UTC+1)</option>
                <option value="Indochina Time (UTC+7)">Indochina Time (UTC+7)</option>
              </select>
            </div>
          </div>

          {/* SAVE BUTTON */}
          <div className="form-actions">
            <button type="submit" className="btn-save">
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* TAB CONTENT: PASSWORD */}
      {activeTab === "Password" && (
        <div className="form-card">
          <div className="form-group">
            <label>Current Password</label>
            <input type="password" placeholder="••••••••" />
          </div>
          <div className="form-group">
            <label>New Password</label>
            <input type="password" placeholder="••••••••" />
          </div>
          <div className="form-actions">
            <button type="button" className="btn-save" onClick={() => alert("Password updated!")}>
              Update Password
            </button>
          </div>
        </div>
      )}

      {/* TAB CONTENT: NOTIFICATIONS */}
      {activeTab === "Notifications" && (
        <div className="form-card">
          <p style={{ fontSize: "14px", color: "#6b7280", margin: 0 }}>
            Configure how you receive email and app notification preferences.
          </p>
        </div>
      )}

      {/* STYLES EXACT MATCH */}
      <style jsx>{`
        .profile-container {
          max-width: 820px;
        }

        .page-header h1 {
          font-size: 22px;
          font-weight: 700;
          color: #111827;
          margin: 0 0 4px 0;
        }

        .page-header p {
          font-size: 13px;
          color: #6b7280;
          margin: 0 0 24px 0;
        }

        /* BANNER CARD */
        .profile-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          padding: 24px;
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 24px;
        }

        .avatar-wrapper {
          position: relative;
        }

        .profile-avatar {
          width: 72px;
          height: 72px;
          background-color: #3b52f6;
          color: white;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          font-weight: 700;
        }

        .camera-btn {
          position: absolute;
          bottom: -4px;
          right: -4px;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background-color: #111827;
          border: 2px solid #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .user-details h2 {
          font-size: 18px;
          font-weight: 700;
          color: #111827;
          margin: 0 0 2px 0;
        }

        .email-sub {
          font-size: 13px;
          color: #6b7280;
          margin: 0 0 10px 0;
        }

        .dot {
          margin: 0 4px;
        }

        .badges-row {
          display: flex;
          gap: 8px;
        }

        .badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 12px;
          font-weight: 600;
          padding: 3px 10px;
          border-radius: 12px;
        }

        .owner-badge {
          background-color: #fef3c7;
          color: #92400e;
        }

        .plan-badge {
          background-color: #ecfdf5;
          color: #047857;
        }

        /* TABS */
        .tabs-bar {
          display: flex;
          gap: 24px;
          border-bottom: 1px solid #e5e7eb;
          margin-bottom: 24px;
        }

        .tab-btn {
          background: transparent;
          border: none;
          padding: 8px 0 12px 0;
          font-size: 14px;
          font-weight: 500;
          color: #6b7280;
          cursor: pointer;
          position: relative;
          transition: color 150ms ease;
        }

        .tab-btn:hover {
          color: #111827;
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
        }

        /* FORM CARD */
        .form-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 16px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .form-group label {
          font-size: 13px;
          font-weight: 600;
          color: #374151;
        }

        .form-group input,
        .form-group select {
          height: 42px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 0 14px;
          font-size: 14px;
          color: #111827;
          background: #ffffff;
          outline: none;
          transition: border-color 150ms ease;
        }

        .form-group input:focus,
        .form-group select:focus {
          border-color: #3b52f6;
        }

        .select-wrapper select {
          width: 100%;
          cursor: pointer;
          appearance: none;
          background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
          background-repeat: no-repeat;
          background-position: right 14px center;
          background-size: 16px;
        }

        .form-actions {
          margin-top: 4px;
        }

        .btn-save {
          background-color: #3b52f6;
          color: #ffffff;
          border: none;
          padding: 10px 24px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 150ms ease;
        }

        .btn-save:hover {
          opacity: 0.9;
        }
      `}</style>
    </div>
  );
}