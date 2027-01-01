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
import { LiquidBackdrop } from "@/components/ui/LiquidBackdrop";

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
    "glass-input w-full rounded-xl text-sm text-lilac-950 placeholder:text-lilac-900/45";

  return (
    <div className="min-h-screen relative text-lilac-950 flex flex-col selection:bg-white selection:text-lilac-950">
      <LiquidBackdrop />

      {/* Glass Header */}
      <header className="sticky top-0 z-30 glass-nav">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group apple-press">
            <div className="w-8 h-8 rounded-xl glass-pill-solid text-lilac-950 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-semibold text-base tracking-tight text-lilac-950">
              LMS
            </span>
          </Link>

          <Link
            href="/"
            className="glass-pill liquid-shine px-3.5 py-1.5 rounded-full text-sm font-medium text-lilac-950 flex items-center gap-1.5"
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
          <div className="text-center mb-8 animate-float-in">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-lilac-950">
              {isRegister ? "Create an account" : "Welcome back"}
            </h1>
            <p className="mt-2 text-sm text-lilac-900/80">
              {isRegister
                ? "Register as a student to access your courses."
                : "Sign in to continue to your academic portal."}
            </p>
          </div>

          {/* Glass Auth Card */}
          <div className="glass-modal rounded-3xl p-6 sm:p-7 animate-float-in stagger-1">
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
                      className="text-xs text-lilac-700 hover:text-lilac-950 transition-colors"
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
                className="glass-pill-lilac liquid-shine w-full mt-2 py-2.5 rounded-full text-lilac-950 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-lilac-950/25 border-t-lilac-950 rounded-full animate-spin" />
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
                className="text-xs text-lilac-700 hover:text-lilac-950 transition-colors"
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
                <div className="h-px flex-1 bg-white/50" />
                <span className="text-[11px] font-medium text-lilac-900/75">

                </span>
                <div className="h-px flex-1 bg-white/50" />
              </div>

              <div className="grid grid-cols-3 gap-2.5 animate-float-in stagger-2">
                {demoAccounts.map(({ label, name: memberName, icon: Icon, email: demoEmail, password: demoPass }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(demoEmail, demoPass)}
                    className="glass-panel glass-panel-hover apple-press flex flex-col items-center justify-center px-2 py-3 rounded-2xl text-lilac-950 disabled:opacity-50"
                  >
                    <Icon className="w-4 h-4 mb-1.5 text-lilac-800" />
                    <span className="text-xs font-medium">{label}</span>
                    <span className="text-[10px] text-lilac-900/70 truncate max-w-full">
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
      <footer className="relative z-10 border-t border-white/35">
        <div className="max-w-5xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-lilac-900/70">
          <span>© {new Date().getFullYear()} LMS</span>
          <span>Next.js · Prisma · TypeScript</span>
        </div>
      </footer>
    </div>
  );
}
