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
  Plus,
  Award,
  ArrowUpRight,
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
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-400 mb-1">Educator portal</p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-950 tracking-[-0.03em]">
              Overview
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Classes, uploaded materials, and submissions awaiting review.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/teacher/assignments"
              className="px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-950 text-xs font-medium transition-colors"
            >
              New assignment
            </Link>
            <Link
              href="/teacher/materials"
              className="px-4 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Upload material
            </Link>
          </div>
        </div>

        {/* Stat Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <StatCard title="Students" value={data?.stats?.assignedStudents || 0} icon={Users} />
            <StatCard title="Classes" value={data?.stats?.classesCount || 0} icon={Layers} />
            <StatCard title="Subjects" value={data?.stats?.subjectsCount || 0} icon={FolderKanban} />
            <StatCard title="Materials" value={data?.stats?.uploadedMaterials || 0} icon={FileText} />
            <StatCard title="Assignments" value={data?.stats?.assignments || 0} icon={FileCheck} />
            <StatCard
              title="To grade"
              value={data?.stats?.pendingSubmissions || 0}
              icon={Clock}
              trend={
                data?.stats?.pendingSubmissions > 0
                  ? { value: "Pending", isPositive: false }
                  : undefined
              }
            />
          </div>
        )}

        {/* Submissions & Uploads */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-slate-400" />
                <h3 className="font-semibold text-sm text-slate-950">Recent submissions</h3>
              </div>
              <Link
                href="/teacher/submissions"
                className="text-xs font-medium text-slate-500 hover:text-slate-950 flex items-center gap-0.5 transition-colors"
              >
                Grading desk <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 flex-1">
              {data?.recentSubmissions?.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  No submissions awaiting grading.
                </p>
              ) : (
                data?.recentSubmissions?.map((sub: any) => (
                  <div key={sub.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900">{sub.student?.name}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {sub.assignment?.title}
                      </p>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(sub.submittedAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={sub.status === "GRADED" ? "success" : "warning"} size="sm">
                        {sub.status}
                      </Badge>
                      <Link
                        href="/teacher/submissions"
                        className="px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-medium transition-colors"
                      >
                        Grade
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-400" />
                  <h3 className="font-semibold text-sm text-slate-950">Uploaded materials</h3>
                </div>
                <Link
                  href="/teacher/materials"
                  className="text-xs font-medium text-slate-500 hover:text-slate-950 flex items-center gap-0.5 transition-colors"
                >
                  View all <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {data?.recentUploads?.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    No materials uploaded yet.
                  </p>
                ) : (
                  data?.recentUploads?.map((mat: any) => (
                    <div key={mat.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 truncate">{mat.title}</p>
                        <p className="text-[11px] text-slate-400">{mat.subject?.name}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatDate(mat.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span>Quick links</span>
              <div className="flex items-center gap-3">
                <Link
                  href="/teacher/announcements"
                  className="font-medium text-slate-600 hover:text-slate-950 transition-colors"
                >
                  Post announcement
                </Link>
                <span className="text-slate-200">·</span>
                <Link
                  href="/teacher/students"
                  className="font-medium text-slate-600 hover:text-slate-950 transition-colors"
                >
                  My students
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
