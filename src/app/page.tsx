"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  GraduationCap,
  Shield,
  Users,
} from "lucide-react";
import { LiquidBackdrop } from "@/components/ui/LiquidBackdrop";

const portals = [
  {
    icon: Shield,
    role: "Administrators",
    description:
      "Manage users, courses, class cohorts, and audit logs from a single workspace.",
    highlights: ["User & role control", "Course builder", "Activity logs"],
  },
  {
    icon: Users,
    role: "Educators",
    description:
      "Share lecture materials, publish assignments, and grade submissions quickly.",
    highlights: ["Scoped rosters", "Materials hub", "Grading desk"],
  },
  {
    icon: GraduationCap,
    role: "Students",
    description:
      "Follow enrolled subjects, submit coursework on time, and track your grades.",
    highlights: ["Notes & resources", "Assignments", "Progress view"],
  },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      if (user.role === "ADMIN") router.push("/admin/dashboard");
      else if (user.role === "TEACHER") router.push("/teacher/dashboard");
      else router.push("/student/dashboard");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen relative flex items-center justify-center">
        <LiquidBackdrop />
        <div className="relative z-10 w-7 h-7 border-2 border-white/60 border-t-lilac-950 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative text-lilac-950 flex flex-col selection:bg-white selection:text-lilac-950">
      <LiquidBackdrop />

      {/* Floating Glass Header */}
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
            className="glass-pill liquid-shine px-4 py-1.5 rounded-full text-sm font-medium text-lilac-950 flex items-center gap-1"
          >
            Sign in
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-6">
        {/* Hero */}
        <section className="pt-20 pb-16 sm:pt-28 sm:pb-24 text-center">
          <p className="animate-float-in inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-lilac-950 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-lilac-800" />
            Role-based academic platform
          </p>

          <h1 className="animate-float-in stagger-1 text-4xl sm:text-6xl font-semibold tracking-[-0.035em] text-lilac-950 max-w-3xl mx-auto leading-[1.08]">
            Simple, focused learning for modern campuses.
          </h1>

          <p className="animate-float-in stagger-2 mt-6 text-base sm:text-lg text-lilac-900/80 max-w-xl mx-auto leading-relaxed">
            Courses, materials, assignments, and grades—organized cleanly for
            administrators, teachers, and students.
          </p>

          <div className="animate-float-in stagger-3 mt-10 flex items-center justify-center gap-3.5">
            <Link
              href="/login"
              className="glass-pill-solid liquid-shine inline-flex items-center gap-2 px-7 py-3 rounded-full text-lilac-950 text-sm font-semibold"
            >
              Open portal
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#portals"
              className="glass-pill liquid-shine inline-flex items-center px-6 py-3 rounded-full text-lilac-950 text-sm font-medium"
            >
              Explore roles
            </a>
          </div>
        </section>

        {/* Floating Liquid Glass Portal Cards */}
        <section id="portals" className="pb-20 sm:pb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {portals.map(({ icon: Icon, role, description, highlights }, idx) => (
              <div
                key={role}
                className={`animate-float-in stagger-${idx + 1} glass-panel glass-panel-hover rounded-3xl p-7 flex flex-col`}
              >
                <div className="w-10 h-10 rounded-2xl glass-pill-solid text-lilac-900 flex items-center justify-center mb-5">
                  <Icon className="w-4 h-4" />
                </div>

                <h2 className="text-base font-semibold text-lilac-950 tracking-tight">
                  {role}
                </h2>

                <p className="mt-2 text-sm text-lilac-900/75 leading-relaxed flex-1">
                  {description}
                </p>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {highlights.map((item) => (
                    <span
                      key={item}
                      className="px-2.5 py-1 rounded-full bg-white/60 border border-white/80 text-[11px] font-medium text-lilac-900"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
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
