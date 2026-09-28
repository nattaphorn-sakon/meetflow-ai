"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { Mail, X } from "lucide-react";

import { apiRequest } from "@/app/lib/api-client";
import { isValidEmail } from "@/app/lib/auth";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [resetUrl, setResetUrl] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    setPending(true);
    const result = await apiRequest<{ resetUrl: string | null }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email: email.trim() }),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.message || "Unable to create a reset link.");
      return;
    }
    if (!result.data?.resetUrl) {
      setError("No account was found.");
      return;
    }
    setResetUrl(result.data.resetUrl);
  };

  return (
    <div className="w-full max-w-[520px] rounded-[24px] bg-white p-6 shadow-xl shadow-blue-100/40 sm:rounded-[32px] sm:p-10">
      <div className="mb-8 flex items-center gap-2">
        <Image src="/images/logo.png" alt="MeetFlow AI" width={60} height={60} priority />
        <span className="text-[22px] font-bold text-[#3B5BFF] sm:text-[25px]">MeetFlow AI</span>
      </div>

      <h1 className="text-[28px] font-bold text-[#3B5BFF] sm:text-[35px]">Forgot password?</h1>
      <p className="mt-3 text-base leading-7 text-gray-500 sm:text-[18px] sm:leading-8">
        Enter your email address and we&apos;ll send you a password reset link.
      </p>

      {mounted && resetUrl
        ? createPortal(
            <div className="fixed top-6 right-6 z-[100] w-[min(22rem,calc(100vw-2rem))] rounded-2xl bg-white p-4 shadow-xl shadow-slate-300/50 ring-1 ring-slate-200">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">
                  Reset link created successfully.
                </p>
                <button
                  type="button"
                  onClick={() => setResetUrl("")}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">It expires in 60 minutes.</p>
              <a
                href={resetUrl}
                className="mt-3 block break-all text-sm font-semibold text-[#3B5BFF] underline"
              >
                {resetUrl}
              </a>
            </div>,
            document.body
          )
        : null}

      <form onSubmit={handleSubmit}>
          <div className="mt-10">
            <label className="mb-3 block font-semibold">Email address</label>
            <div className="relative">
              <Mail
                className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400"
                size={20}
              />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your gmail"
                className="h-14 w-full rounded-full border border-[#E5E7EB] pl-14 pr-6 outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
              />
            </div>
          </div>
          {error && <p className="mt-4 text-sm font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="mt-8 h-14 w-full rounded-full bg-[#3B5BFF] text-lg font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2F4AE8] hover:shadow-lg hover:shadow-blue-500/30 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {pending ? "Sending..." : "Send reset link"}
          </button>
        </form>

      <div className="mt-8 text-center">
        <Link href="/login" className="font-medium text-[#3B5BFF] hover:underline">
          Back to Sign in
        </Link>
      </div>
    </div>
  );
}
