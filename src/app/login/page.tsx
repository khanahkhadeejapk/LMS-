"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  GraduationCap,
  Lock,
  Mail,
  Shield,
  Users,
} from "lucide-react";
import Link from "next/link";
import team from "@/config/team.json";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [classId, setClassId] = useState("");
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    fetch("/api/auth/register")
      .then((res) => res.json())
      .then((data) => setClasses(data.classes || []))
      .catch(() => { });
  }, []);

  const handleLogin = async (
    e?: React.FormEvent,
    customEmail?: string,
    customPass?: string
  ) => {
    if (e) e.preventDefault();
    const loginEmail = customEmail || email;
    const loginPassword = customPass || password;

    if (!loginEmail || !loginPassword) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to log in.");
        return;
      }

      showToast(`Welcome back, ${data.user.name}!`);
      await refreshUser();
      router.push(data.redirectTo || "/");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, phone, classId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to register.");
        setLoading(false);
        return;
      }
      await handleLogin(undefined, email, password);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  const handleDemoLogin = (roleEmail: string, rolePass: string) => {
    setEmail(roleEmail);
    setPassword(rolePass);
    handleLogin(undefined, roleEmail, rolePass);
  };

  const demoAccounts = [
    {
      label: "Admin",
      name: team.admin.name,
      icon: Shield,
      email: team.admin.email,
      password: "admin123",
    },
    {
      label: "Teacher",
      name: team.teacher.name,
      icon: Users,
      email: team.teacher.email,
      password: "teacher123",
    },
    {
      label: "Student",
      name: team.student.name,
      icon: GraduationCap,
      email: team.student.email,
      password: "student123",
    },
  ];

  const inputClassName =
    "w-full rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-colors";

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-indigo-600 selection:text-white">
      {/* Subtle top wash matching landing page */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(99,102,241,0.09),transparent)]"
      />

      {/* Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center transition-transform group-hover:scale-105">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-semibold text-base tracking-tight text-slate-900">
              LMS
            </span>
          </Link>

          <Link
            href="/"
            className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-14 sm:py-20">
        <div className="w-full max-w-sm">
          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
              {isRegister ? "Create an account" : "Welcome back"}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {isRegister
                ? "Register as a student to access your courses."
                : "Sign in to continue to your academic portal."}
            </p>
          </div>

          {/* Auth Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-7">
            {error && (
              <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <form
              onSubmit={isRegister ? handleRegister : handleLogin}
              className="space-y-4"
            >
              {isRegister && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jane Doe"
                      className={`${inputClassName} px-3.5 py-2.5`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Phone{" "}
                      <span className="text-slate-400 font-normal">
                        (optional)
                      </span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 555 0100"
                      className={`${inputClassName} px-3.5 py-2.5`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Class
                    </label>
                    <select
                      required
                      value={classId}
                      onChange={(e) => setClassId(e.target.value)}
                      className={`${inputClassName} px-3.5 py-2.5`}
                    >
                      <option value="">Choose your class</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={`${inputClassName} pl-10 pr-3.5 py-2.5`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Password
                  </label>
                  {!isRegister && (
                    <Link
                      href="/forgot-password"
                      className="text-xs text-slate-500 hover:text-slate-900 transition-colors"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${inputClassName} pl-10 pr-3.5 py-2.5`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 active:bg-slate-900 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>{isRegister ? "Creating account..." : "Signing in..."}</span>
                  </>
                ) : (
                  <>
                    <span>{isRegister ? "Create account" : "Sign in"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Toggle register / login */}
            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError("");
                }}
                className="text-xs text-slate-500 hover:text-slate-900 transition-colors"
              >
                {isRegister
                  ? "Already have an account? Sign in"
                  : "First time here? Register as a student"}
              </button>
            </div>
          </div>

          {/* Minimal Demo Access */}
          {!isRegister && (
            <div className="mt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-px flex-1 bg-slate-200/80" />
                <span className="text-[11px] font-medium text-slate-400">

                </span>
                <div className="h-px flex-1 bg-slate-200/80" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {demoAccounts.map(({ label, name: memberName, icon: Icon, email: demoEmail, password: demoPass }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(demoEmail, demoPass)}
                    className="flex flex-col items-center justify-center px-2 py-3 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-100/80 hover:border-slate-300 text-slate-900 transition-colors disabled:opacity-50"
                  >
                    <Icon className="w-4 h-4 mb-1.5 text-slate-700" />
                    <span className="text-xs font-medium">{label}</span>
                    <span className="text-[10px] text-slate-400 truncate max-w-full">
                      {memberName}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} LMS</span>
          <span>Next.js · Prisma · TypeScript</span>
        </div>
      </footer>
    </div>
  );
}
