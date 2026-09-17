"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/app/context/AuthContext";
import { homePathForRole } from "@/lib/home-path";

export default function Home() {
  const router = useRouter();
  const { user, ready } = useAuth();

  useEffect(() => {
    if (!ready) return;
    router.replace(user ? homePathForRole(user.role) : "/login");
  }, [ready, router, user]);

  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-5xl font-bold">MeetFlow AI</h1>
    </main>
  );
}
