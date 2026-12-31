"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import {
  TrendingUp,
  FileCheck,
  Clock,
  Award,
  BookOpen,
  FolderKanban,
} from "lucide-react";

export default function StudentProgressPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/progress")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Academic Progress & Metrics</h1>
          <p className="text-xs text-slate-500 mt-1">
            Visual milestones tracking coursework completion rates and performance per subject.
          </p>
        </div>

        {/* 4 Progress Metric Cards */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              title="Overall Completion"
              value={`${data?.overallSummary?.overallCompletionRate || 0}%`}
              icon={TrendingUp}
              iconBg="bg-slate-100"
              iconColor="text-slate-600"
            />
            <StatCard
              title="Tasks Finished"
              value={data?.overallSummary?.totalSubmitted || 0}
              subtitle={`Out of ${data?.overallSummary?.totalAssignments || 0} total tasks`}
              icon={FileCheck}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-600"
            />
            <StatCard
              title="Tasks Remaining"
              value={data?.overallSummary?.totalPending || 0}
              icon={Clock}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
            />
            <StatCard
              title="Mean Score"
              value={data?.overallSummary?.overallAverageGrade ? `${data.overallSummary.overallAverageGrade}%` : "100%"}
              icon={Award}
              iconBg="bg-slate-100"
              iconColor="text-slate-600"
            />
          </div>
        )}

        {/* Subject Progress Cards */}
        <div className="space-y-4">
          <h3 className="font-semibold tracking-[-0.02em] text-sm text-slate-900">Curriculum Subject Breakdown</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data?.subjectProgress?.map((sub: any) => (
              <div
                key={sub.subjectId}
                className="p-6 rounded-2xl bg-white border border-slate-200/80 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded-lg bg-slate-100 text-teal-700 border border-teal-200">
                      {sub.subjectCode}
                    </span>
                    {sub.averageScore !== null && (
                      <span className="font-mono font-bold text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                        Score: {sub.averageScore}%
                      </span>
                    )}
                  </div>

                  <h4 className="font-semibold tracking-[-0.02em] text-base text-slate-900">{sub.subjectName}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Instructor: {sub.teacherName}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>Task Completion</span>
                    <span>
                      {sub.submittedCount} / {sub.totalAssignments} tasks ({sub.completionRate}%)
                    </span>
                  </div>

                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-slate-950 h-full rounded-full transition-all duration-500"
                      style={{ width: `${sub.completionRate}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
