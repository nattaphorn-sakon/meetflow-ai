"use client";
import { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { BsMicrosoft } from "react-icons/bs";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginForm() {
   const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);

  return (
    <section className="flex min-h-screen items-center justify-center bg-white">
      <div className="w-full max-w-[520px] px-4">

        <h1 className="mt-12 text-[35px] font-bold text-[#111827] text-center">
          Welcome back
        </h1>

        <p className="-mt-1 text-[20px] text-[#6B7280] text-center">
          Sign in to your workspace
        </p>
        <div className="mt-10">
  <label className="mb-3 block text-[18px] font-semibold text-[#374151]">
    Email address
  </label>

  <input
    type="email"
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
<div className="mt-6 flex items-center justify-between">

  <label className="flex items-center gap-3">

    <input
      type="checkbox"
      className="h-5 w-5 rounded border-gray-300"
    />

    <span className="text-[17px] text-gray-700">
      Remember me
    </span>

  </label>

  <Link
  href="/forgot-password"
  className="text-[17px] font-medium text-[#3B82F6] hover:underline"
>
  Forgot password?
</Link>

</div>
<button
  onClick={() => router.push("/dashboard")}
  className="mt-5 h-14 w-full rounded-full bg-[#3B5BFF] text-xl font-semibold text-white transition-all hover:bg-[#2F4AE8]"
>
  Sign in
</button>
      
      <div className="mt-5 text-center text-[18px] text-gray-500">
  Don't have an account?{" "}
  <Link
  href="/register"
  className="font-semibold text-[#3B5BFF] hover:underline"
>
  Create account
</Link>
</div>
<div className="my-10 flex items-center">
  <div className="h-px flex-1 bg-gray-200"></div>

  <span className="mx-6 text-[16px] text-gray-400">
    Or continue with
  </span>

  <div className="h-px flex-1 bg-gray-200"></div>
</div>
<div className="grid grid-cols-2 gap-5">
  <button className="flex h-14 items-center justify-center gap-3 rounded-full border border-gray-200 bg-white text-[17px] font-medium transition hover:bg-gray-100">
  <FcGoogle size={24} />
  Google
</button>

  <button className="flex h-14 items-center justify-center gap-3 rounded-full border border-gray-200 bg-white text-[17px] font-medium transition hover:bg-gray-100">
  <BsMicrosoft size={20} className="text-[#00A4EF]" />
  Microsoft
</button>
</div>
</div>

    </section>
  );
}