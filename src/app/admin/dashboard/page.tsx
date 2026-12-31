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
  Plus,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { formatRelativeTime } from "@/lib/utils";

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
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-400 mb-1">Admin portal</p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-950 tracking-[-0.03em]">
              Overview
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Academic metrics, user activity, and submission status.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/courses"
              className="px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-950 text-xs font-medium transition-colors"
            >
              New course
            </Link>
            <Link
              href="/admin/students"
              className="px-4 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add student
            </Link>
          </div>
        </div>

        {/* Stat Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
            <StatCard title="Students" value={data?.stats?.totalStudents || 0} icon={GraduationCap} />
            <StatCard title="Teachers" value={data?.stats?.totalTeachers || 0} icon={Users} />
            <StatCard title="Courses" value={data?.stats?.totalCourses || 0} icon={BookOpen} />
            <StatCard title="Classes" value={data?.stats?.totalClasses || 0} icon={Layers} />
            <StatCard title="Subjects" value={data?.stats?.totalSubjects || 0} icon={FolderKanban} />
            <StatCard title="Active users" value={data?.stats?.activeUsers || 0} icon={UserCheck} />
            <StatCard title="Inactive users" value={data?.stats?.inactiveUsers || 0} icon={UserX} />
            <StatCard title="Materials" value={data?.stats?.totalMaterials || 0} icon={FileText} />
            <StatCard title="Assignments" value={data?.stats?.totalAssignments || 0} icon={FileCheck} />
            <StatCard title="Pending" value={data?.stats?.pendingSubmissions || 0} icon={Clock} />
          </div>
        )}

        {/* Telemetry & Class Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 flex flex-col justify-between">
            <div>
              <h3 className="font-semibold text-sm text-slate-950">Assignment telemetry</h3>
              <p className="text-xs text-slate-500 mt-1">
                Submission distribution across active assignments.
              </p>

              <div className="space-y-4 mt-6">
                {data?.charts?.submissions?.map((item: any) => {
                  const total =
                    data.charts.submissions.reduce((acc: number, c: any) => acc + c.count, 0) || 1;
                  const pct = Math.round((item.count / total) * 100);
                  return (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700">{item.name}</span>
                        <span className="text-slate-400">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: item.color || "#0f172a",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span>Database sync</span>
              <span className="font-medium text-slate-700 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Live
              </span>
            </div>
          </div>

          <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="font-semibold text-sm text-slate-950">Class batches</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Enrolled students and active subjects per batch.
                </p>
              </div>
              <Link
                href="/admin/classes"
                className="text-xs font-medium text-slate-500 hover:text-slate-950 flex items-center gap-0.5 shrink-0 transition-colors"
              >
                View all <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {data?.charts?.classDistribution?.map((cls: any, i: number) => (
                <div
                  key={i}
                  className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/40 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">{cls.name}</span>
                    <Badge variant="outline" size="sm">
                      {cls.subjects} subjects
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Enrolled</span>
                    <span className="font-medium text-slate-800">{cls.students} students</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Activity & Users */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-slate-400" />
                <h3 className="font-semibold text-sm text-slate-950">Recent activity</h3>
              </div>
              <Link
                href="/admin/activity"
                className="text-xs font-medium text-slate-500 hover:text-slate-950 flex items-center gap-0.5 transition-colors"
              >
                Audit log <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {data?.recentActivity?.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No recent activity.</p>
              ) : (
                data?.recentActivity?.map((log: any) => (
                  <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-800 truncate">{log.details}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {log.user?.name || "System"} · {log.action}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-slate-200/80">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-400" />
                <h3 className="font-semibold text-sm text-slate-950">Recent users</h3>
              </div>
              <Link
                href="/admin/students"
                className="text-xs font-medium text-slate-500 hover:text-slate-950 flex items-center gap-0.5 transition-colors"
              >
                Manage <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100">
              {data?.recentUsers?.map((u: any) => (
                <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900">{u.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant="outline" size="sm">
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
