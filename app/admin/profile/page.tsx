"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, KeyRound, UserRound } from "lucide-react";

import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { useToast } from "@/app/components/ui/Toast";
import { useAuth } from "@/app/context/AuthContext";
import { api } from "@/app/lib/api";
import {
  DEFAULT_TIMEZONE,
  PROFILE_TIMEZONES,
  validateProfileInput,
} from "@/app/lib/auth";

export default function AdminProfilePage() {
  const { user, ready, updateProfile, applyUser, refreshUser } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoMenuRef = useRef<HTMLDivElement>(null);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [removePhotoOpen, setRemovePhotoOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    jobTitle: "",
    timezone: DEFAULT_TIMEZONE,
  });

  useEffect(() => {
    if (!ready || !user) return;
    setFormData({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      jobTitle: user.jobTitle ?? "",
      timezone: user.timezone || DEFAULT_TIMEZONE,
    });
  }, [ready, user]);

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

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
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
    <div className="max-w-4xl space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Profile</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your admin account details without leaving the admin console.
        </p>
      </div>

      <div className="flex items-center gap-5 rounded-2xl border border-gray-200 bg-white p-6">
        <div className="relative">
          <div className="h-[72px] w-[72px] overflow-hidden rounded-2xl">
            <UserAvatar
              profileLink={false}
              src={displayAvatar}
              userId={user?.userId}
              email={displayEmail}
              firstName={displayFirst}
              lastName={displayLast}
              name={`${displayFirst} ${displayLast}`.trim()}
              alt={`${displayFirst} ${displayLast}`.trim()}
              className="flex h-full w-full items-center justify-center overflow-hidden text-2xl font-bold text-white"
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
              className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#111827]"
              type="button"
              onClick={() => setPhotoMenuOpen((open) => !open)}
              disabled={uploading}
              aria-label="Profile photo actions"
            >
              <Camera size={13} color="#ffffff" />
            </button>
            {photoMenuOpen ? (
              <div className="absolute top-7 right-0 z-20 min-w-[150px] rounded-xl border border-gray-200 bg-white p-1 shadow-lg">
                <button
                  type="button"
                  className="block w-full rounded-lg px-2.5 py-2 text-left text-[13px] text-gray-900 hover:bg-gray-100"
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
                    className="block w-full rounded-lg px-2.5 py-2 text-left text-[13px] text-red-600 hover:bg-gray-100"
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
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            {`${displayFirst} ${displayLast}`.trim() || "Admin"}
          </h2>
          <p className="text-[13px] text-gray-500">
            {displayEmail || "—"}
            {displayJob ? (
              <>
                {" "}
                <span className="mx-1">•</span> {displayJob}
              </>
            ) : null}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6"
      >
        <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
          <UserRound className="h-5 w-5 text-blue-600" />
          <div>
            <h2 className="text-base font-semibold text-gray-900">Account details</h2>
            <p className="text-xs text-gray-500">Name, title, and timezone for this admin account</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-gray-700">
            First name
            <input
              type="text"
              value={formData.firstName}
              onChange={(e) => handleChange("firstName", e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-gray-700">
            Last name
            <input
              type="text"
              value={formData.lastName}
              onChange={(e) => handleChange("lastName", e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
        </div>

        <label className="block text-sm font-medium text-gray-700">
          Email address
          <input
            type="email"
            value={formData.email}
            disabled
            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-normal text-gray-500"
          />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Job title
          <input
            type="text"
            value={formData.jobTitle}
            onChange={(e) => handleChange("jobTitle", e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </label>

        <label className="block text-sm font-medium text-gray-700">
          Timezone
          <select
            value={formData.timezone}
            onChange={(e) => handleChange("timezone", e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-normal text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {PROFILE_TIMEZONES.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </label>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#3B5BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2f4ce6] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>

      <form
        className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6"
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
        <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
          <KeyRound className="h-5 w-5 text-blue-600" />
          <div>
            <h2 className="text-base font-semibold text-gray-900">Password</h2>
            <p className="text-xs text-gray-500">Change the password for this admin account</p>
          </div>
        </div>

        <label className="block text-sm font-medium text-gray-700">
          Current password
          <input
            type="password"
            placeholder="••••••••"
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value);
              setPasswordError("");
            }}
            className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          New password
          <input
            type="password"
            placeholder="••••••••"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setPasswordError("");
            }}
            className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </label>
        {passwordError ? <p className="text-sm text-red-600">{passwordError}</p> : null}
        <button
          type="submit"
          disabled={passwordSaving}
          className="rounded-lg bg-[#3B5BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2f4ce6] disabled:opacity-60"
        >
          {passwordSaving ? "Updating..." : "Update Password"}
        </button>
      </form>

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
    </div>
  );
}
