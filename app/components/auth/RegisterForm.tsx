"use client";

import { useState } from "react";
import { Eye, EyeOff, Check } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const hasLength = password.length >= 8;

const hasUppercase = /[A-Z]/.test(password);

const hasNumberOrSymbol =
  /[0-9!@#$%^&*(),.?":{}|<>]/.test(password);

const passwordsMatch =
  password !== "" &&
  password === confirmPassword;

  return (
    <div className="w-full max-w-[720px] rounded-[32px] bg-white px-12 py-12 shadow-xl shadow-blue-100/40">

      {/* Logo */}

      <div className="-mt-10 -ml-2 mb-10 flex items-center  gap-2 ">
  <Image
    src="/images/logo.png"
    alt="MeetFlow AI"
    width={60}
    height={60}
    priority
  />

  <span className=" text-[25px] font-bold text-[#3B5BFF]">
    MeetFlow AI
  </span>
</div>

      {/* Title */}

      <h2 className="-mt-5  text-[35px] font-bold tracking-tight text-[#3B5BFF]">
        Create your account
      </h2>

      <p className="-mt-1.5  text-[20px] text-[#6B7280]">
        Join 12,000+ teams already using MeetFlow
      </p>

      {/* Name */}

      <div className="mt-8 grid grid-cols-2 gap-6">

        <div>
          <label className="mb-2 block font-semibold">
            First name
          </label>

          <input
            className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
            placeholder="Enter your name"
          />
        </div>

        <div>
          <label className="mb-2 block font-semibold">
            Last name
          </label>

          <input
            className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
            placeholder="Enter your last name"
          />
        </div>

      </div>

      {/* Email */}

      <div className="mt-6">

        <label className="mb-2 block font-semibold">
          Work email
        </label>

        <input
          className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
          placeholder="Enter your gmail"
        />

      </div>

      {/* Password */}

      <div className="mt-6">

        <label className="mb-2 block font-semibold">
          Password
        </label>

        <div className="relative">

          <input
  type={showPassword ? "text" : "password"}
  value={password}
  onChange={(e) => setPassword(e.target.value)}
  placeholder="Enter your password"
  className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 pr-16 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
/>

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400"
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>

        </div>

      </div>

      {/* Confirm */}

      <div className="mt-6">

        <label className="mb-2 block font-semibold">
          Confirm password
        </label>

        <div className="relative">

          <input
  type={showConfirmPassword ? "text" : "password"}
  value={confirmPassword}
  onChange={(e) => setConfirmPassword(e.target.value)}
  placeholder="Re-enter password"
  className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 pr-16 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
/>

          <button
            type="button"
            onClick={() =>
              setShowConfirmPassword(!showConfirmPassword)
            }
            className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400"
          >
            {showConfirmPassword ? (
              <EyeOff size={20} />
            ) : (
              <Eye size={20} />
            )}
          </button>

        </div>

      </div>

      {/* Password Rules */}

     <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-4 text-[15px] ">

  <div
    className={`flex items-center gap-3 transition-all ${
      hasLength ? "text-[#3B5BFF]" : "text-gray-400"
    }`}
  >
    <div
  className={`flex h-5 w-5 items-center justify-center rounded-full ${
    hasLength ? "bg-[#3B5BFF]" : "bg-gray-200"
  }`}
>
  {hasLength && (
    <Check
      size={13}
      strokeWidth={3}
      className="text-white"
    />
  )}
</div>

    <span>8+ characters</span>
  </div>

  <div
    className={`flex items-center gap-3 transition-all ${
      hasUppercase ? "text-[#3B5BFF]" : "text-gray-400"
    }`}
  >
    <div
      className={`flex h-5 w-5 items-center justify-center rounded-full transition-all ${
        hasUppercase
          ? "bg-[#3B5BFF]"
          : "bg-gray-200"
      }`}
    >
      {hasUppercase && (
  <Check
    size={13}
    strokeWidth={3}
    className="text-white"
  />
)}
    </div>

    <span>Uppercase letter</span>
  </div>

  <div
    className={`flex items-center gap-3 transition-all ${
      hasNumberOrSymbol ? "text-[#3B5BFF]" : "text-gray-400"
    }`}
  >
    <div
      className={`flex h-5 w-5 items-center justify-center rounded-full transition-all ${
        hasNumberOrSymbol
          ? "bg-[#3B5BFF]"
          : "bg-gray-200"
      }`}
    >
     {hasUppercase && (
  <Check
    size={13}
    strokeWidth={3}
    className="text-white"
  />
)}
    </div>

    <span>Number or symbol</span>
  </div>

  <div
    className={`flex items-center gap-3 transition-all ${
      passwordsMatch ? "text-[#3B5BFF]" : "text-gray-400"
    }`}
  >
    <div
      className={`flex h-5 w-5 items-center justify-center rounded-full transition-all ${
        passwordsMatch
          ? "bg-[#3B5BFF]"
          : "bg-gray-200"
      }`}
    >
     {hasUppercase && (
  <Check
    size={13}
    strokeWidth={3}
    className="text-white"
  />
)}
    </div>

    <span>Passwords match</span>
  </div>

</div>

      {/* Button */}

      <button className="mt-8 h-14 w-full rounded-full bg-[#3B5BFF] text-xl font-semibold text-white">
        Create account
      </button>

      {/* Login */}

      <p className="mt-8 text-center text-gray-500">
  Already have an account?{" "}
  <Link
    href="/login"
    className="font-semibold text-[#3B5BFF] hover:underline"
  >
    Sign in
  </Link>
</p>

      {/* Terms */}

      <p className="mt-6 text-center text-sm text-gray-400">
        By creating an account you agree to our{" "}
        <span className="underline">
          Terms of Service
        </span>{" "}
        and{" "}
        <span className="underline">
          Privacy Policy
        </span>
      </p>

    </div>
  );
}