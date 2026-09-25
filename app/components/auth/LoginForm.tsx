"use client";

import { useEffect, useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { BsMicrosoft } from "react-icons/bs";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/app/context/AuthContext";
import { isValidEmail } from "@/app/lib/auth";
import { useToast } from "@/app/components/ui/Toast";
import { postLoginPath } from "@/lib/home-path";

export default function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const created = new URLSearchParams(window.location.search).get("created");
    if (created === "1") {
      showToast("Account created successfully. Please sign in.");
    }
  }, [showToast]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextEmail = String(formData.get("email") ?? email).trim().toLowerCase();
    const nextPassword = String(formData.get("password") ?? password);
    if (!nextEmail) {
      setError("Email is required.");
      return;
    }
    if (!isValidEmail(nextEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!nextPassword.trim()) {
      setError("Password is required.");
      return;
    }
    setEmail(nextEmail);
    setPassword(nextPassword);
    setSubmitting(true);
    const result = await login(nextEmail, nextPassword, remember);
    setSubmitting(false);
    if (result.error || !result.user) {
      setError(result.error || "Invalid email or password");
      return;
    }
    showToast("Signed in successfully");
    const next = new URLSearchParams(window.location.search).get("next");
    router.push(postLoginPath(result.user.role, next));
  };

  return (
    <section className="flex min-h-screen items-center justify-center bg-white">
      <div className="w-full max-w-[520px] px-4">
        <h1 className="mt-8 text-center text-[28px] font-bold text-[#111827] sm:mt-12 sm:text-[35px]">
          Welcome back
        </h1>
        <p className="mt-1 text-center text-base text-[#6B7280] sm:text-[20px]">
          Sign in to your workspace
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mt-10">
            <label className="mb-3 block text-[18px] font-semibold text-[#374151]">
              Email address
            </label>
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
              }}
              placeholder="Enter your gmail"
              className="h-14 w-full rounded-full border border-[#E5E7EB] px-8 text-[18px] outline-none transition focus:border-[#3B82F6]"
            />
          </div>

          <div className="mt-4">
            <label className="mb-3 block text-[18px] font-semibold text-[#374151]">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                placeholder="Enter your password"
                className="h-14 w-full rounded-full border border-[#E5E7EB] px-8 pr-16 text-[18px] outline-none transition focus:border-[#3B82F6]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-4 text-sm font-medium text-red-600">{error}</p>
          )}

          <div className="mt-6 flex items-center justify-between">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="h-5 w-5 rounded border-gray-300"
              />
              <span className="text-[17px] text-gray-700">Remember me</span>
            </label>
            <Link
              href="/forgot-password"
              className="text-[17px] font-medium text-[#3B82F6] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 h-14 w-full rounded-full bg-[#3B5BFF] text-xl font-semibold text-white transition-all hover:bg-[#2F4AE8] disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-5 text-center text-[18px] text-gray-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#3B5BFF] hover:underline"
          >
            Create account
          </Link>
        </div>

        <div className="my-10 flex items-center">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="mx-6 text-[16px] text-gray-400">Or continue with</span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5">
          <button
            type="button"
            onClick={() =>
              showToast("Google integration is not connected yet.", "info")
            }
            className="flex h-12 items-center justify-center gap-3 rounded-full border border-gray-200 bg-white text-base font-medium transition hover:bg-gray-100 sm:h-14 sm:text-[17px]"
          >
            <FcGoogle size={24} />
            Google
          </button>
          <button
            type="button"
            onClick={() =>
              showToast("Microsoft integration is not connected yet.", "info")
            }
            className="flex h-12 items-center justify-center gap-3 rounded-full border border-gray-200 bg-white text-base font-medium transition hover:bg-gray-100 sm:h-14 sm:text-[17px]"
          >
            <BsMicrosoft size={20} className="text-[#00A4EF]" />
            Microsoft
          </button>
        </div>
      </div>
    </section>
  );
}
