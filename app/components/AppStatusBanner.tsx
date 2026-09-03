"use client";

import { useApp } from "@/app/context/AppContext";

export default function AppStatusBanner() {
  const { ready, loadError } = useApp();
  if (!ready) {
    return <p className="mb-4 text-sm text-gray-500">Loading...</p>;
  }
  if (loadError) {
    return <p className="mb-4 text-sm text-red-600">{loadError}</p>;
  }
  return null;
}
