"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import {
  BookOpen,
  FolderKanban,
  FileText,
  FileCheck,
  Clock,
  Award,
  ArrowRight,
  Download,
  AlertCircle,
  Megaphone,
} from "lucide-react";
import Link from "next/link";
import { formatDate, getDeadlineStatus, formatFileSize, getFileIconColor } from "@/lib/utils";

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
        {/* Welcome Greeting Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
              Student Learning Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              Welcome back, {user?.name}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/80 mt-2 max-w-xl leading-relaxed">
              Track your coursework deadlines, download subject lecture notes, and review instructor feedback.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/student/assignments"
                className="px-4 py-2 rounded-xl bg-white text-indigo-900 text-xs font-bold shadow hover:bg-indigo-50 transition-all flex items-center gap-1.5"
              >
                <FileCheck className="w-4 h-4 text-indigo-600" /> Pending Assignments (
                {data?.stats?.pendingAssignmentsCount || 0})
              </Link>
              <Link
                href="/student/materials"
                className="px-4 py-2 rounded-xl bg-indigo-700/60 hover:bg-indigo-700 text-white text-xs font-semibold border border-indigo-500/50 transition-all"
              >
                Browse Lecture Notes
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Academic Summary Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              title="Enrolled Classes"
              value={data?.stats?.enrolledClasses || 0}
              icon={BookOpen}
              iconBg="bg-indigo-50"
              iconColor="text-indigo-600"
            />
            <StatCard
              title="Active Subjects"
              value={data?.stats?.subjectsCount || 0}
              icon={FolderKanban}
              iconBg="bg-teal-50"
              iconColor="text-teal-600"
            />
            <StatCard
              title="Tasks Pending"
              value={data?.stats?.pendingAssignmentsCount || 0}
              icon={Clock}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
              trend={
                data?.stats?.pendingAssignmentsCount > 0
                  ? { value: "Due Soon", isPositive: false }
                  : undefined
              }
            />
            <StatCard
              title="Average Grade"
              value={data?.stats?.averageGrade ? `${data.stats.averageGrade}%` : "100%"}
              subtitle={`${data?.stats?.completedAssignmentsCount || 0} tasks evaluated`}
              icon={Award}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-600"
            />
          </div>
        )}

        {/* Main Content: Pending Assignments & Recent Announcements */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pending Coursework */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-indigo-600" />
                  <h3 className="font-bold text-sm text-slate-900">Upcoming Assignments & Deadlines</h3>
                </div>
                <Link
                  href="/student/assignments"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {data?.pendingAssignments?.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    🎉 You have completed all assignments! No pending deadlines.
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
                          <p className="text-xs font-bold text-slate-900">{assign.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {assign.subject?.name} • Max {assign.maxMarks} points
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${deadline.color}`}
                          >
                            <Clock className="w-3 h-3" />
                            {formatDate(assign.dueDate)}
                          </span>

                          <Link
                            href="/student/assignments"
                            className="px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition-all"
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
          </div>

          {/* Institutional Announcements */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-purple-600" />
                  <h3 className="font-bold text-sm text-slate-900">Campus Bulletins</h3>
                </div>
                <Link
                  href="/student/announcements"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  View All
                </Link>
              </div>

              <div className="space-y-3">
                {data?.recentAnnouncements?.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No announcements.</p>
                ) : (
                  data?.recentAnnouncements?.map((item: any) => (
                    <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-xs text-slate-900 line-clamp-1">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {item.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Recently Shared Materials */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-sm text-slate-900">Recently Uploaded Notes & Slides</h3>
            </div>
            <Link
              href="/student/materials"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Browse All Materials
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data?.recentMaterials?.length === 0 ? (
              <p className="col-span-full text-xs text-slate-400 py-6 text-center">
                No new learning materials uploaded yet.
              </p>
            ) : (
              data?.recentMaterials?.map((mat: any) => (
                <div
                  key={mat.id}
                  className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{mat.title}</p>
                    <p className="text-[11px] text-slate-500">{mat.subject?.name}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {formatDate(mat.createdAt)}
                    </span>
                  </div>

                  <a
                    href={mat.fileUrl}
                    download={mat.fileName}
                    className="p-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 shrink-0 transition-colors"
                    title="Download Note"
                  >
                    <Download className="w-4 h-4" />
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
