"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle2, Mail } from "lucide-react";
import { LiquidBackdrop } from "@/components/ui/LiquidBackdrop";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(data.message);
      setSubmitted(true);
    } catch {
      setMessage("Failed to process request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative text-lilac-950 flex flex-col selection:bg-white selection:text-lilac-950">
      <LiquidBackdrop />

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
            href="/login"
            className="glass-pill liquid-shine px-3.5 py-1.5 rounded-full text-sm font-medium text-lilac-950 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Sign in
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-14 sm:py-20">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8 animate-float-in">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-lilac-950">
              Reset password
            </h1>
            <p className="mt-2 text-sm text-lilac-900/80">
              Enter your email to receive recovery instructions.
            </p>
          </div>

          <div className="glass-modal rounded-3xl p-6 sm:p-7 animate-float-in stagger-1">
            {submitted ? (
              <div className="text-center py-2">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-950 mb-1.5">
                  Check your email
                </h3>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                  {message}
                </p>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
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
                      className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-lilac-950 placeholder:text-lilac-900/45"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="glass-pill-lilac liquid-shine w-full py-2.5 rounded-full text-lilac-950 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? "Sending link..." : "Send reset link"}
                </button>

                <div className="text-center pt-1">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-xs text-lilac-700 hover:text-lilac-950 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Return to sign in
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/35">
        <div className="max-w-5xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-lilac-900/70">
          <span>© {new Date().getFullYear()} LMS</span>
          <span>Next.js · Prisma · TypeScript</span>
        </div>
      </footer>
    </div>
  );
}
