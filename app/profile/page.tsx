"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import UserAvatar from "@/app/components/ui/UserAvatar";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import { api } from "@/app/lib/api";
import {
  DEFAULT_TIMEZONE,
  PROFILE_TIMEZONES,
  validateProfileInput,
} from "@/app/lib/auth";

export default function ProfilePage() {
  const router = useRouter();
  const { user, ready, updateProfile, applyUser, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<"Personal" | "Password" | "Notifications">("Personal");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [removePhotoOpen, setRemovePhotoOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoMenuRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    jobTitle: "",
    timezone: DEFAULT_TIMEZONE,
  });

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    setFormData({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      jobTitle: user.jobTitle ?? "",
      timezone: user.timezone || DEFAULT_TIMEZONE,
    });
  }, [ready, user, router]);

  useEffect(() => {
    if (!photoMenuOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (photoMenuRef.current?.contains(event.target as Node)) return;
      setPhotoMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [photoMenuOpen]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const invalid = validateProfileInput(formData);
    if (invalid) {
      setError(invalid);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const result = await api.patchProfile({
        first_name: formData.firstName,
        last_name: formData.lastName,
        job_title: formData.jobTitle,
        timezone: formData.timezone,
      });
      if (!result.ok || !result.data) {
        setError(result.message || "Could not save profile. Please try again.");
        return;
      }
      applyUser(result.data);
      const persistError = updateProfile({
        ...formData,
        email: result.data.email || formData.email,
      });
      if (persistError) {
        setError(persistError);
        return;
      }
      await refreshUser();
      showToast("Profile updated successfully");
    } catch {
      setError("Could not save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarClick = () => {
    setPhotoMenuOpen((open) => !open);
  };

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Only JPEG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setUploading(true);
    setError("");
    const result = await api.uploadAvatar(file);
    setUploading(false);
    if (!result.ok || !result.data) {
      setError(result.message || "Could not upload image.");
      return;
    }
    applyUser(result.data);
    await refreshUser();
    showToast("Profile photo updated");
  };

  const handleRemovePhoto = async () => {
    setUploading(true);
    const result = await api.deleteAvatar();
    setUploading(false);
    if (!result.ok || !result.data) {
      setError(result.message || "Could not remove photo.");
      return;
    }
    applyUser(result.data);
    await refreshUser();
    setRemovePhotoOpen(false);
    showToast("Profile photo removed");
  };

  const displayFirst = user?.firstName ?? "";
  const displayLast = user?.lastName ?? "";
  const displayEmail = user?.email ?? "";
  const displayJob = user?.jobTitle ?? "";
  const displayAvatar = user?.profileImage ?? null;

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
          <div className="profile-avatar">
            <UserAvatar
              profileLink={false}
              src={displayAvatar}
              userId={user?.userId}
              email={displayEmail}
              firstName={displayFirst}
              lastName={displayLast}
              name={`${displayFirst} ${displayLast}`.trim()}
              alt={`${displayFirst} ${displayLast}`.trim()}
              className="flex h-full w-full items-center justify-center overflow-hidden text-[24px] font-bold text-white"
            />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handleAvatarChange}
          />
          <div className="relative" ref={photoMenuRef}>
            <button
              className="camera-btn"
              type="button"
              onClick={handleAvatarClick}
              disabled={uploading}
              aria-label="Profile photo actions"
            >
              <Camera size={13} color="#ffffff" />
            </button>
            {photoMenuOpen ? (
              <div className="photo-menu">
                <button
                  type="button"
                  onClick={() => {
                    setPhotoMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                >
                  Change photo
                </button>
                {displayAvatar ? (
                  <button
                    type="button"
                    className="danger"
                    onClick={() => {
                      setPhotoMenuOpen(false);
                      setRemovePhotoOpen(true);
                    }}
                  >
                    Remove photo
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="user-details">
          <h2 data-no-translate="true">
            {`${displayFirst} ${displayLast}`.trim() || "Your profile"}
          </h2>
          <p className="email-sub">
            {displayEmail || "—"}
            {displayJob ? (
              <>
                {" "}
                <span className="dot">•</span> {displayJob}
              </>
            ) : null}
          </p>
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
              readOnly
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
                {PROFILE_TIMEZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SAVE BUTTON */}
          <div className="form-actions">
            {error ? <p className="form-error">{error}</p> : null}
            <button type="submit" className="btn-save" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}

      {/* TAB CONTENT: PASSWORD */}
      {activeTab === "Password" && (
        <form
          className="form-card"
          onSubmit={async (event) => {
            event.preventDefault();
            if (passwordSaving) return;
            if (!currentPassword.trim()) {
              setPasswordError("Current password is required.");
              return;
            }
            if (!newPassword.trim()) {
              setPasswordError("New password is required.");
              return;
            }
            setPasswordSaving(true);
            setPasswordError("");
            const result = await api.changePassword({
              current_password: currentPassword,
              new_password: newPassword,
            });
            setPasswordSaving(false);
            if (!result.ok) {
              setPasswordError(result.message || "Unable to update password.");
              return;
            }
            setCurrentPassword("");
            setNewPassword("");
            showToast("Password updated successfully");
          }}
        >
          <div className="form-group">
            <label>Current Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setPasswordError("");
              }}
            />
          </div>
          <div className="form-group">
            <label>New Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setPasswordError("");
              }}
            />
          </div>
          <div className="form-actions">
            {passwordError ? <p className="form-error">{passwordError}</p> : null}
            <button type="submit" className="btn-save" disabled={passwordSaving}>
              {passwordSaving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      )}

      {/* TAB CONTENT: NOTIFICATIONS */}
      {activeTab === "Notifications" && (
        <div className="form-card">
          <label style={{ display: "flex", alignItems: "center", fontSize: 14, color: "#374151" }}>
            <input
              type="checkbox"
              defaultChecked
              onChange={() => showToast("Notification preferences saved locally")}
              style={{ marginRight: 8 }}
            />
            Email meeting invites
          </label>
          <label style={{ display: "flex", alignItems: "center", fontSize: 14, color: "#374151" }}>
            <input type="checkbox" defaultChecked style={{ marginRight: 8 }} />
            AI summary digest
          </label>
        </div>
      )}

      <ConfirmDialog
        isOpen={removePhotoOpen}
        onClose={() => setRemovePhotoOpen(false)}
        title="Remove profile photo?"
        message="Your profile will use the default avatar with your initials."
        confirmLabel="Remove"
        onConfirm={() => {
          void handleRemovePhoto();
        }}
        closeOnConfirm={false}
      />

      {/* STYLES EXACT MATCH */}
      <style jsx>{`
        .profile-container {
          width: 100%;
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
          border-radius: 16px;
          overflow: hidden;
        }

        .profile-avatar :global(img),
        .profile-avatar :global(span) {
          width: 72px;
          height: 72px;
          border-radius: 16px;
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

        .photo-menu {
          position: absolute;
          top: 28px;
          right: -8px;
          z-index: 20;
          min-width: 150px;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
          background: #ffffff;
          padding: 4px;
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12);
        }

        .photo-menu button {
          display: block;
          width: 100%;
          border: 0;
          background: transparent;
          border-radius: 8px;
          padding: 8px 10px;
          text-align: left;
          font-size: 13px;
          color: #111827;
          cursor: pointer;
        }

        .photo-menu button:hover {
          background: #f3f4f6;
        }

        .photo-menu button.danger {
          color: #dc2626;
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

        .form-group input:read-only {
          background: #f9fafb;
          color: #6b7280;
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

        .form-error {
          margin: 0 0 10px 0;
          font-size: 13px;
          font-weight: 500;
          color: #dc2626;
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

        .btn-save:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        @media (max-width: 767px) {
          .profile-card {
            flex-direction: column;
            align-items: flex-start;
          }

          .form-row {
            grid-template-columns: 1fr;
          }

          .page-header h1 {
            font-size: 22px;
          }
        }

        :global(html.dark) .page-header h1,
        :global(html.dark) .user-details h2,
        :global(html.dark) .card-title,
        :global(html.dark) .form-group label {
          color: var(--mf-text) !important;
        }

        :global(html.dark) .page-header p,
        :global(html.dark) .email-sub {
          color: var(--mf-muted);
        }

        :global(html.dark) .tab-btn:hover {
          color: var(--mf-text);
        }

        :global(html.dark) .tabs-bar {
          border-bottom-color: var(--mf-border);
        }

        :global(html.dark) .profile-card,
        :global(html.dark) .form-card {
          background: var(--mf-card);
          border-color: var(--mf-border);
        }

        :global(html.dark) .camera-btn {
          border-color: var(--mf-card);
        }

        :global(html.dark) .form-group input,
        :global(html.dark) .form-group select {
          background: var(--mf-card);
          color: var(--mf-text);
          border-color: var(--mf-border);
        }
      `}</style>
    </div>
  );
}