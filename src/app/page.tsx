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
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col selection:bg-indigo-600 selection:text-white">
      {/* Subtle top wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(99,102,241,0.09),transparent)]"
      />

      {/* Header */}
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
            href="/login"
            className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1"
          >
            Sign in
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-6">
        {/* Hero */}
        <section className="pt-24 pb-20 sm:pt-32 sm:pb-28 text-center">
          <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-600 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
            Role-based academic platform
          </p>

          <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.035em] text-slate-950 max-w-3xl mx-auto leading-[1.08]">
            Simple, focused learning for modern campuses.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-500 max-w-xl mx-auto leading-relaxed">
            Courses, materials, assignments, and grades—organized cleanly for
            administrators, teachers, and students.
          </p>

          <div className="mt-10 flex items-center justify-center gap-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-medium transition-colors"
            >
              Open portal
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#portals"
              className="inline-flex items-center px-5 py-3 rounded-full border border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:text-slate-950 text-sm font-medium transition-colors"
            >
              Explore roles
            </a>
          </div>
        </section>

        {/* Portals */}
        <section
          id="portals"
          className="border-t border-slate-200/80 py-16 sm:py-20"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
            {portals.map(({ icon: Icon, role, description, highlights }) => (
              <div
                key={role}
                className="py-8 md:py-2 md:px-8 first:pt-0 md:first:pl-0 last:pb-0 md:last:pr-0 flex flex-col"
              >
                <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center mb-5">
                  <Icon className="w-4 h-4" />
                </div>

                <h2 className="text-base font-semibold text-slate-950 tracking-tight">
                  {role}
                </h2>

                <p className="mt-2 text-sm text-slate-500 leading-relaxed flex-1">
                  {description}
                </p>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {highlights.map((item) => (
                    <span
                      key={item}
                      className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-100 text-[11px] font-medium text-slate-600"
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
      <footer className="relative z-10 border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} LMS</span>
          <span>Next.js · Prisma · TypeScript</span>
        </div>
      </footer>
    </div>
  );
}
