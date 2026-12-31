"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { useToast } from "@/context/ToastContext";
import {
  TrendingUp,
  Award,
  FileCheck,
  Clock,
  Users,
} from "lucide-react";

export default function TeacherProgressPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [progressData, setProgressData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const { showToast } = useToast();

  const fetchStudents = async () => {
    try {
      const res = await fetch("/api/users?role=STUDENT&limit=100");
      if (res.ok) {
        const data = await res.json();
        const stds = data.users || [];
        setStudents(stds);
        if (stds.length > 0) {
          setSelectedStudentId(stds[0].id);
          fetchStudentProgress(stds[0].id);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentProgress = async (studentId: string) => {
    try {
      const res = await fetch(`/api/progress?studentId=${studentId}`);
      if (res.ok) {
        const data = await res.json();
        setProgressData(data);
      }
    } catch {
      showToast("Failed to fetch student progress", "error");
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleStudentChange = (id: string) => {
    setSelectedStudentId(id);
    fetchStudentProgress(id);
  };

  const currentStudent = students.find((s) => s.id === selectedStudentId);

  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Student Academic Progress</h1>
            <p className="text-xs text-slate-500 mt-1">
              Analyze assignment submission ratios, grade distributions, and curriculum engagement.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Select Student:</span>
            <select
              value={selectedStudentId}
              onChange={(e) => handleStudentChange(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.studentProfile?.studentId || s.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Student Banner & Stats */}
        {currentStudent && progressData && (
          <>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={
                    currentStudent.avatarUrl ||
                    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                      currentStudent.name
                    )}`
                  }
                  alt={currentStudent.name}
                  className="w-12 h-12 rounded-full border border-slate-200 object-cover"
                />
                <div>
                  <h3 className="text-base font-semibold tracking-[-0.02em] text-slate-900">{currentStudent.name}</h3>
                  <p className="text-xs text-slate-500">
                    ID: {currentStudent.studentProfile?.studentId || "N/A"} • {currentStudent.email}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block mb-0.5">Average Performance</span>
                <span className="text-xl font-mono font-semibold tracking-[-0.02em] text-slate-900">
                  {progressData.overallSummary?.overallAverageGrade
                    ? `${progressData.overallSummary.overallAverageGrade}%`
                    : "N/A"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                title="Enrolled Subjects"
                value={progressData.overallSummary?.totalSubjects || 0}
                icon={Users}
                iconBg="bg-slate-100"
                iconColor="text-slate-600"
              />
              <StatCard
                title="Assignments Completed"
                value={progressData.overallSummary?.totalSubmitted || 0}
                subtitle={`Out of ${progressData.overallSummary?.totalAssignments || 0} tasks`}
                icon={FileCheck}
                iconBg="bg-emerald-50"
                iconColor="text-emerald-600"
              />
              <StatCard
                title="Pending Tasks"
                value={progressData.overallSummary?.totalPending || 0}
                icon={Clock}
                iconBg="bg-amber-50"
                iconColor="text-amber-600"
              />
              <StatCard
                title="Completion Rate"
                value={`${progressData.overallSummary?.overallCompletionRate || 0}%`}
                icon={TrendingUp}
                iconBg="bg-slate-100"
                iconColor="text-slate-600"
              />
            </div>

            {/* Subject Breakdown Table */}
            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="font-bold text-sm text-slate-900">Subject Breakdown & Grades</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3.5 px-4">Subject</th>
                      <th className="py-3.5 px-4">Class Batch</th>
                      <th className="py-3.5 px-4">Assignments Progress</th>
                      <th className="py-3.5 px-4">Completion %</th>
                      <th className="py-3.5 px-4 text-right">Average Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {progressData.subjectProgress?.map((sub: any) => (
                      <tr key={sub.subjectId} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900">{sub.subjectName}</p>
                          <p className="text-[11px] font-mono text-slate-400">{sub.subjectCode}</p>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{sub.className}</td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {sub.submittedCount} / {sub.totalAssignments} submitted
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-slate-950 h-full rounded-full"
                                style={{ width: `${sub.completionRate}%` }}
                              />
                            </div>
                            <span className="font-bold text-slate-700">{sub.completionRate}%</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {sub.averageScore !== null ? (
                            <span className="font-mono font-bold text-emerald-600 text-sm">
                              {sub.averageScore}%
                            </span>
                          ) : (
                            <span className="text-slate-400">Ungraded</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
