"use client";

import React, { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";

interface AttendanceRecord {
  id: string;
  date: string;
  status: "PRESENT" | "LATE" | "ABSENT";
  notes: string | null;
  class: { id: string; name: string };
  subject: { id: string; name: string; code: string } | null;
  markedBy: { id: string; name: string } | null;
}

interface BreakdownRow {
  key: string;
  classId: string;
  className: string;
  subjectName: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  rate: number;
}

export default function StudentAttendancePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [breakdown, setBreakdown] = useState<BreakdownRow[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    rate: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/attendance")
      .then((res) => res.json())
      .then((data) => {
        setRecords(data.records || []);
        setBreakdown(data.breakdown || []);
        if (data.summary) setSummary(data.summary);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const badgeVariant = (status: string) => {
    if (status === "PRESENT") return "success";
    if (status === "LATE") return "warning";
    return "danger";
  };

  return (
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-8">
        <div>
          <p className="text-xs font-medium text-slate-400 mb-1">Student portal</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Attendance
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Your attendance record across enrolled classes and subjects.
          </p>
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
              title="Attendance rate"
              value={summary.total > 0 ? `${summary.rate}%` : "—"}
              subtitle={`${summary.total} sessions recorded`}
              icon={CalendarCheck}
              trend={
                summary.total > 0 && summary.rate < 75
                  ? { value: "Below 75%", isPositive: false }
                  : undefined
              }
            />
            <StatCard title="Present" value={summary.present} icon={CheckCircle2} />
            <StatCard title="Late" value={summary.late} icon={Clock} />
            <StatCard title="Absent" value={summary.absent} icon={XCircle} />
          </div>
        )}

        {/* Per-subject breakdown */}
        {breakdown.length > 0 && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-950">
              By class & subject
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {breakdown.map((row) => (
                <div
                  key={row.key}
                  className="p-4 rounded-xl border border-slate-200/70 bg-slate-50/40 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {row.className}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {row.subjectName}
                      </p>
                    </div>
                    <Badge
                      variant={row.rate >= 75 ? "success" : "warning"}
                      size="sm"
                    >
                      {row.rate}%
                    </Badge>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        row.rate >= 75 ? "bg-slate-950" : "bg-amber-500"
                      }`}
                      style={{ width: `${row.rate}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {row.present} present · {row.late} late · {row.absent} absent
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Attendance Log */}
        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-950">History</h3>
            <span className="text-[11px] text-slate-400">
              {records.length} record(s)
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Loading attendance…
            </div>
          ) : records.length === 0 ? (
            <div className="p-12 text-center space-y-1.5">
              <CalendarCheck className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-900">
                No attendance recorded yet
              </p>
              <p className="text-xs text-slate-500">
                Your attendance sessions will appear here once marked by your teacher.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4">Class / Subject</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {records.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-5 font-mono text-[11px] text-slate-600">
                        {rec.date}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        <span className="font-medium text-slate-900">
                          {rec.class.name}
                        </span>
                        {rec.subject ? ` · ${rec.subject.code}` : " · Class-wide"}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={badgeVariant(rec.status)} size="sm">
                          {rec.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-5 text-slate-500">
                        {rec.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
