"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Settings,
  LogOut,
  ChevronUp,
} from "lucide-react";
import UserAvatar from "@/app/components/ui/UserAvatar";

export type UserMenuProps = {
  name?: string;
  email?: string;
  initials?: string;
  avatarUrl?: string | null;
  userId?: number | string | null;
  profileHref?: string;
  settingsHref?: string;
  loginHref?: string;
  onLogout?: () => void | Promise<void>;
};

const AUTH_STORAGE_KEYS = ["token", "auth", "session", "user"];

function clearAuthStorage() {
  if (typeof window === "undefined") return;

  AUTH_STORAGE_KEYS.forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
}

export default function UserMenu({
  name = "",
  email = "",
  initials = "?",
  avatarUrl = null,
  userId = null,
  profileHref = "/profile",
  settingsHref = "/settings",
  loginHref = "/login",
  onLogout,
}: UserMenuProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleMenu = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        closeMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, closeMenu]);

  const handleLogout = async () => {
    closeMenu();
    clearAuthStorage();
    await onLogout?.();
    router.push(loginHref);
  };

  return (
    <div
      ref={menuRef}
      className="mt-auto shrink-0 border-t border-[var(--mf-border)] p-4"
    >
      <button
        type="button"
        onClick={toggleMenu}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-gray-50 p-2.5 transition-all hover:bg-gray-100"
      >
        <div className="flex items-center gap-2.5">
          <UserAvatar
            profileLink={false}
            src={avatarUrl}
            name={name}
            email={email}
            userId={userId}
            initials={initials}
            alt={name}
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold text-white"
          />

          <div className="min-w-0 text-left">
            <p
              data-no-translate="true"
              className="truncate text-sm font-semibold text-[var(--mf-text)]"
            >
              {name}
            </p>

            <p className="truncate text-xs text-gray-500">
              {email}
            </p>
          </div>
        </div>

        <ChevronUp
          size={16}
          className={`shrink-0 text-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        role="menu"
        aria-hidden={!isOpen}
        className={`overflow-hidden transition-all duration-200 ease-in-out ${
          isOpen
            ? "mt-2 max-h-48 opacity-100"
            : "max-h-0 opacity-0"
        }`}
      >
        <div className="space-y-0.5">
          <Link
            href={profileHref}
            role="menuitem"
            onClick={closeMenu}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 transition-all hover:bg-gray-100"
          >
            <User size={16} className="text-gray-500" />
            Profile
          </Link>

          <Link
            href={settingsHref}
            role="menuitem"
            onClick={closeMenu}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 transition-all hover:bg-gray-100"
          >
            <Settings size={16} className="text-gray-500" />
            Settings
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-500 transition-all hover:bg-red-50"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
