"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/ui/StatCard";
import { useAuth } from "@/context/AuthContext";
import {
  BookOpen,
  FolderKanban,
  FileText,
  FileCheck,
  Clock,
  Award,
  ArrowUpRight,
  Download,
  Megaphone,
} from "lucide-react";
import Link from "next/link";
import { formatDate, getDeadlineStatus } from "@/lib/utils";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-8">
        {/* Clean Editorial Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200/70">
          <div>
            <p className="text-xs font-medium text-slate-400 mb-1">Student portal</p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-950 tracking-[-0.03em]">
              Welcome back, {user?.name}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Track deadlines, browse lecture notes, and review feedback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/student/materials"
              className="px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-950 text-xs font-medium transition-colors"
            >
              Browse notes
            </Link>
            <Link
              href="/student/assignments"
              className="px-4 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
            >
              <FileCheck className="w-3.5 h-3.5" />
              Assignments ({data?.stats?.pendingAssignmentsCount || 0})
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <StatCard
              title="Enrolled classes"
              value={data?.stats?.enrolledClasses || 0}
              icon={BookOpen}
            />
            <StatCard
              title="Active subjects"
              value={data?.stats?.subjectsCount || 0}
              icon={FolderKanban}
            />
            <StatCard
              title="Pending tasks"
              value={data?.stats?.pendingAssignmentsCount || 0}
              icon={Clock}
              trend={
                data?.stats?.pendingAssignmentsCount > 0
                  ? { value: "Due soon", isPositive: false }
                  : undefined
              }
            />
            <StatCard
              title="Average grade"
              value={data?.stats?.averageGrade ? `${data.stats.averageGrade}%` : "100%"}
              subtitle={`${data?.stats?.completedAssignmentsCount || 0} evaluated`}
              icon={Award}
            />
          </div>
        )}

        {/* Assignments & Announcements */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-slate-400" />
                <h3 className="font-semibold text-sm text-slate-950">Upcoming assignments</h3>
              </div>
              <Link
                href="/student/assignments"
                className="text-xs font-medium text-slate-500 hover:text-slate-950 flex items-center gap-0.5 transition-colors"
              >
                View all <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {data?.pendingAssignments?.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">
                  All caught up — no pending deadlines.
                </div>
              ) : (
                data?.pendingAssignments?.map((assign: any) => {
                  const deadline = getDeadlineStatus(assign.dueDate);
                  return (
                    <div
                      key={assign.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900">{assign.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {assign.subject?.name} · Max {assign.maxMarks} points
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${deadline.color}`}
                        >
                          <Clock className="w-3 h-3" />
                          {formatDate(assign.dueDate)}
                        </span>

                        <Link
                          href="/student/assignments"
                          className="px-3.5 py-1 rounded-full bg-slate-950 hover:bg-slate-800 text-white font-medium text-[11px] transition-colors"
                        >
                          Submit
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200/80">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-slate-400" />
                <h3 className="font-semibold text-sm text-slate-950">Announcements</h3>
              </div>
              <Link
                href="/student/announcements"
                className="text-xs font-medium text-slate-500 hover:text-slate-950 flex items-center gap-0.5 transition-colors"
              >
                View all <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {data?.recentAnnouncements?.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No announcements.</p>
              ) : (
                data?.recentAnnouncements?.map((item: any) => (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-medium text-xs text-slate-900 line-clamp-1">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {item.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Recently Shared Materials */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-400" />
              <h3 className="font-semibold text-sm text-slate-950">Recent materials</h3>
            </div>
            <Link
              href="/student/materials"
              className="text-xs font-medium text-slate-500 hover:text-slate-950 flex items-center gap-0.5 transition-colors"
            >
              Browse all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {data?.recentMaterials?.length === 0 ? (
              <p className="col-span-full text-xs text-slate-400 py-8 text-center">
                No materials uploaded yet.
              </p>
            ) : (
              data?.recentMaterials?.map((mat: any) => (
                <div
                  key={mat.id}
                  className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/40 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 truncate">{mat.title}</p>
                    <p className="text-[11px] text-slate-500">{mat.subject?.name}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {formatDate(mat.createdAt)}
                    </span>
                  </div>

                  <a
                    href={mat.fileUrl}
                    download={mat.fileName}
                    className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-950 shrink-0 transition-colors"
                    title="Download material"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
