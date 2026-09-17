"use client";

import { ChevronLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import {
  canSafelyUseHistoryBack,
  getPreviousAppPath,
  shouldShowBackButton,
} from "@/app/lib/navigation-history";

type BackButtonProps = {
  label?: string;
};

export default function BackButton({ label }: BackButtonProps) {
  const pathname = usePathname();
  const router = useRouter();

  if (!shouldShowBackButton(pathname)) return null;

  const handleBack = () => {
    const previous = getPreviousAppPath();
    if (!previous) {
      router.push(pathname.startsWith("/admin") ? "/admin" : "/dashboard");
      return;
    }
    if (canSafelyUseHistoryBack()) {
      router.back();
      return;
    }
    router.push(previous);
  };

  return (
    <button
      type="button"
      aria-label={label || "Go back"}
      onClick={handleBack}
      className={
        label
          ? "inline-flex h-11 shrink-0 items-center gap-1 rounded-xl -ml-2 pl-0 pr-1 text-black transition hover:bg-[var(--mf-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B5BFF]"
          : "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--mf-muted)] transition hover:bg-[var(--mf-subtle)] hover:text-[var(--mf-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B5BFF]"
      }
    >
      <ChevronLeft size={28} aria-hidden="true" className="shrink-0" />
      {label ? (
        <span className="pr-1 text-xl font-semibold leading-none text-black">
          {label}
        </span>
      ) : null}
    </button>
  );
}
