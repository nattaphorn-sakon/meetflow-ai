"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Check } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { useAuth } from "@/app/context/AuthContext";
import { isValidEmail } from "@/app/lib/auth";
import { useToast } from "@/app/components/ui/Toast";
import { apiRequest } from "@/app/lib/api-client";

export default function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [allowRegistration, setAllowRegistration] = useState(true);
  const [passwordMinLength, setPasswordMinLength] = useState(8);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await apiRequest<{
        allowRegistration: boolean;
        passwordMinLength: number;
      }>("/api/system");
      if (cancelled || !result.ok || !result.data) return;
      setAllowRegistration(result.data.allowRegistration);
      setPasswordMinLength(result.data.passwordMinLength);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const hasLength = password.length >= passwordMinLength;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumberOrSymbol = /[0-9!@#$%^&*(),.?":{}|<>]/.test(password);
  const passwordsMatch = password !== "" && password === confirmPassword;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!allowRegistration) {
      setError("New registrations are currently disabled.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const nextFirstName = String(formData.get("firstName") ?? firstName).trim();
    const nextLastName = String(formData.get("lastName") ?? lastName).trim();
    const nextEmail = String(formData.get("email") ?? email).trim().toLowerCase();
    const nextPassword = String(formData.get("password") ?? password);
    const nextConfirmPassword = String(
      formData.get("confirmPassword") ?? confirmPassword
    );
    setFirstName(nextFirstName);
    setLastName(nextLastName);
    setEmail(nextEmail);
    setPassword(nextPassword);
    setConfirmPassword(nextConfirmPassword);

    const nextHasLength = nextPassword.length >= passwordMinLength;
    const nextHasUppercase = /[A-Z]/.test(nextPassword);
    const nextHasNumberOrSymbol = /[0-9!@#$%^&*(),.?":{}|<>]/.test(nextPassword);
    const nextPasswordsMatch =
      nextPassword !== "" && nextPassword === nextConfirmPassword;

    if (!nextFirstName || !nextLastName) {
      setError("First name and last name are required.");
      return;
    }
    if (!nextEmail) {
      setError("Work email is required.");
      return;
    }
    if (!isValidEmail(nextEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!nextHasLength || !nextHasUppercase || !nextHasNumberOrSymbol) {
      setError("Password does not meet the requirements.");
      return;
    }
    if (!nextPasswordsMatch) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    const result = await register({
      firstName: nextFirstName,
      lastName: nextLastName,
      email: nextEmail,
      password: nextPassword,
    });
    setSubmitting(false);
    if (result) {
      setError(result);
      return;
    }
    showToast("Account created successfully. Please sign in.");
    router.push("/login?created=1");
  };

  return (
    <div className="w-full max-w-[720px] rounded-[24px] bg-white px-5 py-8 shadow-xl shadow-blue-100/40 sm:rounded-[32px] sm:px-12 sm:py-12">
      <div className="mb-8 flex items-center gap-2 sm:-mt-10 sm:-ml-2 sm:mb-10">
        <Image src="/images/logo.png" alt="MeetFlow AI" width={60} height={60} priority />
        <span className="text-[22px] font-bold text-[#3B5BFF] sm:text-[25px]">MeetFlow AI</span>
      </div>

      <h2 className="text-[28px] font-bold tracking-tight text-[#3B5BFF] sm:-mt-5 sm:text-[35px]">
        Create your account
      </h2>
      <p className="mt-1.5 text-base text-[#6B7280] sm:text-[20px]">
        Join 12,000+ teams already using MeetFlow
      </p>

      <form onSubmit={handleSubmit}>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="mb-2 block font-semibold">First name</label>
            <input
              name="firstName"
              autoComplete="given-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
              placeholder="Enter your name"
            />
          </div>
          <div>
            <label className="mb-2 block font-semibold">Last name</label>
            <input
              name="lastName"
              autoComplete="family-name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
              placeholder="Enter your last name"
            />
          </div>
        </div>

        <div className="mt-6">
          <label className="mb-2 block font-semibold">Work email</label>
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
            placeholder="Enter your gmail"
          />
        </div>

        <div className="mt-6">
          <label className="mb-2 block font-semibold">Password</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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

        <div className="mt-6">
          <label className="mb-2 block font-semibold">Confirm password</label>
          <div className="relative">
            <input
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter password"
              className="h-14 w-full rounded-full border border-[#E5E7EB] bg-white px-6 pr-16 text-[16px] outline-none transition-all duration-200 focus:border-[#3B5BFF] focus:ring-4 focus:ring-blue-100"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400"
            >
              {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-4 text-[15px] sm:grid-cols-2">
          {[
            { ok: hasLength, label: `${passwordMinLength}+ characters` },
            { ok: hasUppercase, label: "Uppercase letter" },
            { ok: hasNumberOrSymbol, label: "Number or symbol" },
            { ok: passwordsMatch, label: "Passwords match" },
          ].map((rule) => (
            <div
              key={rule.label}
              className={`flex items-center gap-3 transition-all ${
                rule.ok ? "text-[#3B5BFF]" : "text-gray-400"
              }`}
            >
              <div
                className={`flex h-5 w-5 items-center justify-center rounded-full ${
                  rule.ok ? "bg-[#3B5BFF]" : "bg-gray-200"
                }`}
              >
                {rule.ok && <Check size={13} strokeWidth={3} className="text-white" />}
              </div>
              <span>{rule.label}</span>
            </div>
          ))}
        </div>

        {!allowRegistration && (
          <p className="mt-4 text-sm font-medium text-red-600">
            New registrations are currently disabled.
          </p>
        )}
        {error && <p className="mt-4 text-sm font-medium text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !allowRegistration}
          className="mt-8 h-14 w-full rounded-full bg-[#3B5BFF] text-xl font-semibold text-white disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-8 text-center text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#3B5BFF] hover:underline">
          Sign in
        </Link>
      </p>
      <p className="mt-6 text-center text-sm text-gray-400">
        By creating an account you agree to our{" "}
        <Link href="/settings" className="underline">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/settings" className="underline">
          Privacy Policy
        </Link>
      </p>
    </div>
  );
}
