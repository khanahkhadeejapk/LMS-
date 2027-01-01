"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { StatCard } from "@/components/ui/StatCard";
import { Award, CheckCircle, Clock, BookOpen } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function StudentGradesPage() {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/assignments")
      .then((res) => res.json())
      .then((data) => setAssignments(data.assignments || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const evaluatedTasks = assignments.filter((a) => a.submissions?.[0]?.status === "GRADED");
  let totalScorePct = 0;
  evaluatedTasks.forEach((a) => {
    const marks = a.submissions[0].gradeMarks;
    totalScorePct += (marks / a.maxMarks) * 100;
  });
  const overallAvg = evaluatedTasks.length > 0 ? (totalScorePct / evaluatedTasks.length).toFixed(1) : "100.0";

  return (
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-lilac-950 tracking-tight">Gradebook & Academic Transcript</h1>
          <p className="text-xs text-lilac-900/80 mt-1">
            Detailed breakdown of completed coursework, points awarded, and instructor evaluative feedback.
          </p>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Cumulative Grade Average"
            value={`${overallAvg}%`}
            icon={Award}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
          <StatCard
            title="Evaluated Deliverables"
            value={evaluatedTasks.length}
            icon={CheckCircle}
            iconBg="bg-lilac-100"
            iconColor="text-slate-600"
          />
          <StatCard
            title="Total Coursework Units"
            value={assignments.length}
            icon={BookOpen}
            iconBg="bg-lilac-50"
            iconColor="text-slate-900"
          />
        </div>

        {/* Grades Table */}
        <div className="bg-white border border-lilac-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-lilac-50/80 border-b border-lilac-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Subject & Assignment</th>
                  <th className="py-3.5 px-4">Score Awarded</th>
                  <th className="py-3.5 px-4">Max Points</th>
                  <th className="py-3.5 px-4">Percentage</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Instructor Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lilac-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Loading grade records...
                    </td>
                  </tr>
                ) : assignments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No assignments assigned yet.
                    </td>
                  </tr>
                ) : (
                  assignments.map((assign) => {
                    const sub = assign.submissions?.[0];
                    const isGraded = sub?.status === "GRADED";
                    const pct = isGraded && assign.maxMarks > 0 ? Math.round((sub.gradeMarks / assign.maxMarks) * 100) : null;

                    return (
                      <tr key={assign.id} className="hover:bg-lilac-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900">{assign.title}</p>
                          <p className="text-[11px] text-slate-400">{assign.subject?.name}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900 text-sm">
                          {isGraded ? `${sub.gradeMarks}` : "-"}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-500">
                          {assign.maxMarks} pts
                        </td>
                        <td className="py-3.5 px-4">
                          {pct !== null ? (
                            <span
                              className={`font-mono font-bold ${
                                pct >= 80 ? "text-emerald-600" : pct >= 60 ? "text-slate-600" : "text-amber-600"
                              }`}
                            >
                              {pct}%
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={
                              isGraded
                                ? "success"
                                : sub
                                ? "warning"
                                : "danger"
                            }
                            size="sm"
                          >
                            {isGraded ? "Graded" : sub ? "Submitted" : "Not Submitted"}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 max-w-sm">
                          {sub?.gradeFeedback ? (
                            <p className="text-slate-700 italic text-[11px] line-clamp-2">
                              "{sub.gradeFeedback}"
                            </p>
                          ) : (
                            <span className="text-slate-400 italic">No feedback entered</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
