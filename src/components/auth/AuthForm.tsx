
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

interface AuthFormProps {
  mode: "login" | "register";
}

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isRegister
        ? "/api/auth/register"
        : "/api/auth/login";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(isRegister ? { name } : {}),
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      router.replace("/");
      router.refresh();

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Register uses smaller inputs; Login keeps its original size.
  const inputClass = `w-full rounded-lg border border-gray-200 bg-white text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white ${
    isRegister
      ? "px-3 py-2 text-xs"
      : "px-3.5 py-2.5 text-sm"
  }`;

  return (
    <main className="flex min-h-dvh items-center justify-center overflow-y-auto bg-gray-50 px-4 py-3 dark:bg-[#09090b]">

      <div className="my-auto w-full max-w-sm">

        {/* Logo */}
        <div
          className={`flex flex-col items-center ${
            isRegister ? "mb-3" : "mb-5"
          }`}
        >
          <div
            className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-blue-500/20 ${
              isRegister ? "mb-2 h-9 w-9" : "mb-2.5 h-11 w-11"
            }`}
          >
            <Sparkles size={isRegister ? 19 : 23} />
          </div>

          <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            NOVA AI
          </h1>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Your intelligent AI assistant
          </p>
        </div>

        {/* Authentication Card */}
        <div
          className={`rounded-xl border border-gray-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-[#111113] ${
            isRegister ? "p-4" : "p-5"
          }`}
        >
          <div className={isRegister ? "mb-3" : "mb-5"}>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {isRegister ? "Create your account" : "Welcome back"}
            </h2>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {isRegister
                ? "Sign up to start using NOVA AI."
                : "Log in to continue your conversations."}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className={isRegister ? "space-y-2.5" : "space-y-3.5"}
          >
            {/* Name */}
            {isRegister && (
              <div className="space-y-1">
                <label
                  htmlFor="name"
                  className="text-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  Full Name
                </label>

                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your name"
                  autoComplete="name"
                  maxLength={80}
                  required
                  className={inputClass}
                />
              </div>
            )}

            {/* Email */}
            <div className="space-y-1">
              <label
                htmlFor="email"
                className="text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                maxLength={254}
                required
                className={inputClass}
              />
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label
                htmlFor="password"
                className="text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  required
                  className={`${inputClass} pr-11`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-white"
                >
                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            {isRegister && (
              <div className="space-y-1">
                <label
                  htmlFor="confirmPassword"
                  className="text-xs font-medium text-gray-700 dark:text-gray-300"
                >
                  Confirm Password
                </label>

                <input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  required
                  className={inputClass}
                />
              </div>
            )}

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className={`flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 ${
                isRegister ? "py-2 text-xs" : "py-2.5 text-sm"
              }`}
            >
              {loading ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Please wait...
                </>
              ) : (
                isRegister ? "Create Account" : "Sign In"
              )}
            </button>
          </form>

          {/* Switch Authentication Mode */}
          <div
            className={`text-center text-xs text-gray-500 dark:text-gray-400 ${
              isRegister ? "mt-3" : "mt-5"
            }`}
          >
            {isRegister ? (
              <>
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Sign in
                </Link>
              </>
            ) : (
              <>
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="mt-3 text-center text-[11px] text-gray-400">
          Powered by NOVA AI
        </p>

      </div>
    </main>
  );
}
