"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Mail, Clock3, LayoutGrid } from "lucide-react";

import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileChat from "@/app/components/profile/ProfileChat";
import { useAuth } from "@/app/context/AuthContext";
import { api, type ProfileDto } from "@/app/lib/api";
import { servedUploadUrl } from "@/app/lib/upload-url";

export default function MemberProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, ready } = useAuth();
  const userId = Number(params.id);
  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [photoOpen, setPhotoOpen] = useState(false);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!Number.isInteger(userId) || userId <= 0) {
      setLoading(false);
      setError("User not found.");
      return;
    }
    if (user.userId === userId) {
      router.replace("/profile");
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError("");
    const load = () =>
      api.user(userId).then((result) => {
        if (cancelled) return;
        setLoading(false);
        if (!result.ok || !result.data) {
          if (!profileRef.current) {
            setError(result.message || "User not found.");
            setProfile(null);
          }
          return;
        }
        setError("");
        setProfile(result.data);
      });
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 10000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [ready, router, user, userId]);

  if (!ready || (user && user.userId === userId)) {
    return null;
  }

  if (loading) {
    return <p className="text-base text-slate-500">Loading profile...</p>;
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-0 w-full flex-1 flex-col rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-base text-slate-600">{error || "User not found."}</p>
      </div>
    );
  }

  const online = Boolean(profile.online);

  return (
    <>
    <div className="-m-6 flex min-h-[calc(100%+3rem)] w-[calc(100%+3rem)] flex-1 flex-col bg-white">
      <div className="shrink-0">
        <div className="h-28 bg-blue-500" />
        <div className="relative z-10 px-8">
          <button
            type="button"
            onClick={() => {
              if (profile.profile_image) setPhotoOpen(true);
            }}
            className={`relative mt-[-3rem] block h-24 w-24 border-0 bg-transparent p-0 ${
              profile.profile_image ? "cursor-pointer" : "cursor-default"
            }`}
            aria-label="ดูรูปโปรไฟล์"
          >
            <UserAvatar
              profileLink={false}
              userId={profile.user_id}
              src={profile.profile_image}
              name={profile.full_name}
              email={profile.email}
              className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white text-3xl font-bold text-white shadow-md"
            />
            <span
              title={online ? "กำลังใช้งาน" : "ออฟไลน์"}
              className={`pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${
                online ? "bg-emerald-500" : "bg-slate-300"
              }`}
              style={{
                top: "calc(50% + (50% - 2px) * 0.7071)",
                left: "calc(50% + (50% - 2px) * 0.7071)",
              }}
            />
          </button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-8 pb-8">
        <h1
          data-no-translate="true"
          className="mt-4 text-2xl font-semibold text-slate-900"
        >
          {profile.full_name}
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-500">
          {profile.job_title || "Workspace member"}
        </p>
        {user ? <ProfileChat peer={profile} /> : null}

        <div className="mt-6 space-y-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
          <div className="flex items-center gap-3 text-sm text-slate-700">
            <Mail size={16} className="shrink-0 text-slate-400" />
            <a href={`mailto:${profile.email}`} className="truncate hover:underline">
              {profile.email}
            </a>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-700">
            <Clock3 size={16} className="shrink-0 text-slate-400" />
            <span>{profile.timezone || "Asia/Bangkok"}</span>
          </div>
        </div>

        {profile.workspaces && profile.workspaces.length > 0 ? (
          <div className="mt-6 shrink-0">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <LayoutGrid size={16} className="text-slate-400" />
              Shared workspaces
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.workspaces.map((workspace) => (
                <span
                  key={workspace.workspace_id}
                  className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700"
                >
                  {workspace.name}
                </span>
              ))}
            </div>
          </div>
        ) : null}

      </div>
    </div>
    {photoOpen && profile.profile_image ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
        onClick={() => setPhotoOpen(false)}
        role="dialog"
        aria-label="รูปโปรไฟล์"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={servedUploadUrl(profile.profile_image)}
          alt={profile.full_name}
          className="max-h-[80vh] max-w-[min(80vw,28rem)] rounded-full object-cover shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        />
      </div>
    ) : null}
    </>
  );
}
