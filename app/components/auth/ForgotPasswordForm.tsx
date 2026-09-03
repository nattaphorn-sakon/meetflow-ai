"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail } from "lucide-react";

import { isValidEmail } from "@/app/lib/auth";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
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
    setSent(true);
  };

  return (
    <div className="w-full max-w-[520px] rounded-[32px] bg-white p-10 shadow-xl shadow-blue-100/40">
      <div className="-ml-1.5 mb-8 flex items-center gap-2">
        <Image src="/images/logo.png" alt="MeetFlow AI" width={60} height={60} priority />
        <span className="text-[25px] font-bold text-[#3B5BFF]">MeetFlow AI</span>
      </div>

      <h1 className="-mt-5 text-[35px] font-bold text-[#3B5BFF]">Forgot password?</h1>
      <p className="mt-3 text-[18px] leading-8 text-gray-500">
        Enter your email address and we&apos;ll send you a password reset link.
      </p>

      {sent ? (
        <div className="mt-10 rounded-2xl bg-blue-50 p-5 text-[16px] text-blue-700">
          If an account exists for {email}, a reset link would be sent. Email delivery
          requires a backend mail service.
        </div>
      ) : (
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
            className="mt-8 h-14 w-full rounded-full bg-[#3B5BFF] text-lg font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#2F4AE8] hover:shadow-lg hover:shadow-blue-500/30"
          >
            Send reset link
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
