"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import {
  GraduationCap,
  Users,
  BookOpen,
  Layers,
  FolderKanban,
  FileText,
  FileCheck,
  Clock,
  UserCheck,
  UserX,
  PlusCircle,
  Activity,
} from "lucide-react";
import Link from "next/link";
import { formatDate, formatRelativeTime } from "@/lib/utils";

export default function AdminDashboardPage() {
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
    <DashboardLayout allowedRoles={["ADMIN"]}>
      <div className="space-y-8">
        {/* Header with Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Admin Overview</h1>
            <p className="text-xs text-slate-500 mt-1">
              Institutional academic metrics, user activities, and submission telemetry.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/admin/students"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" /> Add Student
            </Link>
            <Link
              href="/admin/courses"
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all shadow-sm"
            >
              New Course
            </Link>
          </div>
        </div>

        {/* 10 Core Stat Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <StatCard
              title="Total Students"
              value={data?.stats?.totalStudents || 0}
              icon={GraduationCap}
              iconBg="bg-blue-50"
              iconColor="text-blue-600"
            />
            <StatCard
              title="Total Teachers"
              value={data?.stats?.totalTeachers || 0}
              icon={Users}
              iconBg="bg-purple-50"
              iconColor="text-purple-600"
            />
            <StatCard
              title="Active Courses"
              value={data?.stats?.totalCourses || 0}
              icon={BookOpen}
              iconBg="bg-indigo-50"
              iconColor="text-indigo-600"
            />
            <StatCard
              title="Class Batches"
              value={data?.stats?.totalClasses || 0}
              icon={Layers}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
            />
            <StatCard
              title="Total Subjects"
              value={data?.stats?.totalSubjects || 0}
              icon={FolderKanban}
              iconBg="bg-teal-50"
              iconColor="text-teal-600"
            />
            <StatCard
              title="Active Accounts"
              value={data?.stats?.activeUsers || 0}
              icon={UserCheck}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-600"
            />
            <StatCard
              title="Inactive Accounts"
              value={data?.stats?.inactiveUsers || 0}
              icon={UserX}
              iconBg="bg-rose-50"
              iconColor="text-rose-600"
            />
            <StatCard
              title="Materials Uploaded"
              value={data?.stats?.totalMaterials || 0}
              icon={FileText}
              iconBg="bg-cyan-50"
              iconColor="text-cyan-600"
            />
            <StatCard
              title="Total Assignments"
              value={data?.stats?.totalAssignments || 0}
              icon={FileCheck}
              iconBg="bg-violet-50"
              iconColor="text-violet-600"
            />
            <StatCard
              title="Pending Submissions"
              value={data?.stats?.pendingSubmissions || 0}
              icon={Clock}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
            />
          </div>
        )}

        {/* Dynamic Visual Breakdown Charts & Class Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Submission Status Visualization */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 mb-1">Assignment Telemetry</h3>
              <p className="text-xs text-slate-500 mb-4">Submission distribution across all active assignments.</p>

              <div className="space-y-3 mt-6">
                {data?.charts?.submissions?.map((item: any) => {
                  const total = data.charts.submissions.reduce((acc: number, c: any) => acc + c.count, 0) || 1;
                  const pct = Math.round((item.count / total) * 100);
                  return (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-700">{item.name}</span>
                        <span className="text-slate-500">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Database Sync</span>
              <span className="font-medium text-emerald-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Live Data
              </span>
            </div>
          </div>

          {/* Class Enrollment Breakdown */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Class Batches & Student Enrollment</h3>
                <p className="text-xs text-slate-500">Enrolled student counts and active subjects per class batch.</p>
              </div>
              <Link href="/admin/classes" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
                View All
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              {data?.charts?.classDistribution?.map((cls: any, i: number) => (
                <div key={i} className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{cls.name}</span>
                    <Badge variant="blue" size="sm">{cls.subjects} Subjects</Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Enrolled Students</span>
                    <span className="font-bold text-slate-800">{cls.students} students</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent System Activity & Recent Users */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Activity Log */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900">Recent Platform Activity</h3>
              </div>
              <Link href="/admin/activity" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
                Full Audit Log
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {data?.recentActivity?.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No recent activity recorded.</p>
              ) : (
                data?.recentActivity?.map((log: any) => (
                  <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{log.details}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        By {log.user?.name || "System"} • <span className="uppercase text-[10px] font-mono">{log.action}</span>
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recently Added Users */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                <h3 className="font-bold text-sm text-slate-900">Recent User Registrations</h3>
              </div>
              <Link href="/admin/students" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
                Manage Users
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {data?.recentUsers?.map((u: any) => (
                <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900">{u.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={u.role === "TEACHER" ? "purple" : u.role === "ADMIN" ? "default" : "blue"} size="sm">
                      {u.role}
                    </Badge>
                    <Badge variant={u.isActive ? "success" : "danger"} size="sm">
                      {u.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
