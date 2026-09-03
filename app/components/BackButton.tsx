"use client";

import { ChevronLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import {
  canSafelyUseHistoryBack,
  getPreviousAppPath,
  shouldShowBackButton,
} from "@/app/lib/navigation-history";

export default function BackButton() {
  const pathname = usePathname();
  const router = useRouter();

  if (!shouldShowBackButton(pathname)) return null;

  const handleBack = () => {
    const previous = getPreviousAppPath();
    if (!previous) {
      router.push("/dashboard");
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
      aria-label="Go back"
      onClick={handleBack}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--mf-muted)] transition hover:bg-[var(--mf-subtle)] hover:text-[var(--mf-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B5BFF]"
    >
      <ChevronLeft size={28} aria-hidden="true" />
    </button>
  );
}
