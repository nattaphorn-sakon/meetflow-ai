"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

import { apiRequest } from "@/app/lib/api-client";

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) {
      setError("This reset link is invalid or has expired.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError("");
    setPending(true);
    const result = await apiRequest<{ updated: boolean }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.message || "Unable to reset password.");
      return;
    }
    setDone(true);
  };

  return (
    <div className="w-full max-w-[520px] rounded-[24px] bg-white p-6 shadow-xl shadow-blue-100/40 sm:rounded-[32px] sm:p-10">
      <div className="mb-8 flex items-center gap-2">
        <Image src="/images/logo.png" alt="MeetFlow AI" width={60} height={60} priority />
        <span className="text-[22px] font-bold text-[#3B5BFF] sm:text-[25px]">MeetFlow AI</span>
      </div>

      <h1 className="text-[28px] font-bold text-[#3B5BFF] sm:text-[35px]">Reset password</h1>
      <p className="mt-3 text-base leading-7 text-gray-500 sm:text-[18px] sm:leading-8">
        Choose a new password for your account.
      </p>

      {done ? (
        <div className="mt-10">
          <div className="rounded-2xl bg-blue-50 p-5 text-[16px] text-blue-700">
            <p>Password updated successfully.</p>
            <p className="mt-2">Sign in with your new password.</p>
          </div>
          <Link
            href="/login"
            className="mt-8 flex h-14 w-full items-center justify-center rounded-full bg-[#3B5BFF] text-lg font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2F4AE8]"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="mt-10">
            <label className="mb-3 block font-semibold">New password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                autoComplete="new-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter a new password"
                className="h-14 w-full rounded-full border border-[#E5E7EB] px-6 pr-14 outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          <div className="mt-6">
            <label className="mb-3 block font-semibold">Confirm password</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                autoComplete="new-password"
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter password"
                className="h-14 w-full rounded-full border border-[#E5E7EB] px-6 pr-14 outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((current) => !current)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          {error && <p className="mt-4 text-sm font-medium text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="mt-8 h-14 w-full rounded-full bg-[#3B5BFF] text-lg font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2F4AE8] hover:shadow-lg hover:shadow-blue-500/30 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {pending ? "Saving..." : "Save new password"}
          </button>
        </form>
      )}

      <div className="mt-8 text-center">
        <Link href="/login" className="font-medium text-[#3B5BFF] hover:underline">
          Back to Sign in
        </Link>
      </div>
    </div>
  );
}
