"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import {
  Users,
  Layers,
  FolderKanban,
  FileText,
  FileCheck,
  Clock,
  PlusCircle,
  Award,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { formatDate, formatRelativeTime } from "@/lib/utils";

export default function TeacherDashboardPage() {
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
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-8">
        {/* Header with Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Faculty Dashboard</h1>
            <p className="text-xs text-slate-500 mt-1">
              Teaching overview, pending grading queue, and student submission tracking.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/teacher/materials"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" /> Upload Material
            </Link>
            <Link
              href="/teacher/assignments"
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all shadow-sm"
            >
              New Assignment
            </Link>
          </div>
        </div>

        {/* 6 Core Stat Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <StatCard
              title="Assigned Students"
              value={data?.stats?.assignedStudents || 0}
              icon={Users}
              iconBg="bg-blue-50"
              iconColor="text-blue-600"
            />
            <StatCard
              title="Assigned Classes"
              value={data?.stats?.classesCount || 0}
              icon={Layers}
              iconBg="bg-purple-50"
              iconColor="text-purple-600"
            />
            <StatCard
              title="My Subjects"
              value={data?.stats?.subjectsCount || 0}
              icon={FolderKanban}
              iconBg="bg-teal-50"
              iconColor="text-teal-600"
            />
            <StatCard
              title="Materials Uploaded"
              value={data?.stats?.uploadedMaterials || 0}
              icon={FileText}
              iconBg="bg-cyan-50"
              iconColor="text-cyan-600"
            />
            <StatCard
              title="Assignments Created"
              value={data?.stats?.assignments || 0}
              icon={FileCheck}
              iconBg="bg-indigo-50"
              iconColor="text-indigo-600"
            />
            <StatCard
              title="Pending to Grade"
              value={data?.stats?.pendingSubmissions || 0}
              icon={Clock}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
              trend={
                data?.stats?.pendingSubmissions > 0
                  ? { value: "Action Needed", isPositive: false }
                  : undefined
              }
            />
          </div>
        )}

        {/* Submissions Pending Grading Queue & Recent Materials */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Submissions Queue */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  <h3 className="font-bold text-sm text-slate-900">Recent Student Submissions</h3>
                </div>
                <Link
                  href="/teacher/submissions"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  Grade Desk <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {data?.recentSubmissions?.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No submissions currently awaiting grading.
                  </p>
                ) : (
                  data?.recentSubmissions?.map((sub: any) => (
                    <div key={sub.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">{sub.student?.name}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {sub.assignment?.title}
                        </p>
                        <span className="text-[10px] text-slate-400">
                          {formatRelativeTime(sub.submittedAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={sub.status === "GRADED" ? "success" : "warning"} size="sm">
                          {sub.status}
                        </Badge>
                        <Link
                          href="/teacher/submissions"
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition-colors"
                        >
                          Grade
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Uploads & Announcements */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <h3 className="font-bold text-sm text-slate-900">Your Uploaded Materials</h3>
                </div>
                <Link
                  href="/teacher/materials"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  View All
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {data?.recentUploads?.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No materials uploaded yet. Click "Upload Material" to share slides with students.
                  </p>
                ) : (
                  data?.recentUploads?.map((mat: any) => (
                    <div key={mat.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{mat.title}</p>
                        <p className="text-[11px] text-slate-400">{mat.subject?.name}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium shrink-0">
                        {formatDate(mat.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">Fast action:</span>
              <div className="flex items-center gap-2">
                <Link
                  href="/teacher/announcements"
                  className="text-xs font-semibold text-slate-700 hover:text-indigo-600"
                >
                  Post Announcement
                </Link>
                <span>•</span>
                <Link
                  href="/teacher/students"
                  className="text-xs font-semibold text-slate-700 hover:text-indigo-600"
                >
                  View My Students
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
