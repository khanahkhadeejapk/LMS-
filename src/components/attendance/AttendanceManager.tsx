"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/context/ToastContext";
import {
  CalendarCheck,
  Check,
  Clock,
  RefreshCw,
  Save,
  Users,
  X,
} from "lucide-react";

type AttendanceStatus = "PRESENT" | "LATE" | "ABSENT";

interface ClassItem {
  id: string;
  name: string;
  course?: { title: string; code: string };
  subjects?: Array<{ id: string; name: string; code: string }>;
}

interface RosterRow {
  studentId: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  studentCode: string | null;
  status: AttendanceStatus | null;
  notes: string;
}

interface StudentSummary {
  studentId: string;
  name: string;
  email: string;
  studentCode: string | null;
  total: number;
  present: number;
  absent: number;
  late: number;
  rate: number;
}

interface HistoryRecord {
  id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  student: { id: string; name: string; email: string };
  class: { id: string; name: string };
  subject: { id: string; name: string; code: string } | null;
  markedBy: { id: string; name: string } | null;
}

function getTodayLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function AttendanceManager({ role }: { role: "ADMIN" | "TEACHER" }) {
  const [tab, setTab] = useState<"mark" | "history">("mark");
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [date, setDate] = useState(getTodayLocal());

  // Mark tab state
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  // History tab state
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);
  const [studentSummaries, setStudentSummaries] = useState<StudentSummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    setLoadingClasses(true);
    fetch("/api/classes")
      .then((res) => res.json())
      .then((data) => {
        const list: ClassItem[] = data.classes || [];
        setClasses(list);
        if (list.length > 0) {
          setSelectedClassId(list[0].id);
        }
      })
      .catch(() => showToast("Failed to load classes", "error"))
      .finally(() => setLoadingClasses(false));
  }, []);

  const currentClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId),
    [classes, selectedClassId]
  );

  const subjects = currentClass?.subjects || [];

  const loadRoster = () => {
    if (!selectedClassId || !date) {
      setRoster([]);
      return;
    }
    setLoadingRoster(true);
    const params = new URLSearchParams({ classId: selectedClassId, date });
    if (selectedSubjectId) params.set("subjectId", selectedSubjectId);

    fetch(`/api/attendance?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load roster");
        setRoster(data.roster || []);
      })
      .catch((err) => showToast(err.message, "error"))
      .finally(() => setLoadingRoster(false));
  };

  const loadHistory = () => {
    setLoadingHistory(true);
    const params = new URLSearchParams({ view: "history" });
    if (selectedClassId) params.set("classId", selectedClassId);
    if (selectedSubjectId) params.set("subjectId", selectedSubjectId);
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);

    fetch(`/api/attendance?${params.toString()}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load records");
        setHistoryRecords(data.records || []);
        setStudentSummaries(data.studentSummaries || []);
      })
      .catch((err) => showToast(err.message, "error"))
      .finally(() => setLoadingHistory(false));
  };

  useEffect(() => {
    if (tab === "mark" && selectedClassId) {
      loadRoster();
    }
  }, [tab, selectedClassId, selectedSubjectId, date]);

  useEffect(() => {
    if (tab === "history") {
      loadHistory();
    }
  }, [tab, selectedClassId, selectedSubjectId, fromDate, toDate]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setRoster((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, status } : row))
    );
  };

  const setStudentNotes = (studentId: string, notes: string) => {
    setRoster((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, notes } : row))
    );
  };

  const markAll = (status: AttendanceStatus) => {
    setRoster((prev) => prev.map((row) => ({ ...row, status })));
  };

  const summary = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    let unmarked = 0;
    for (const r of roster) {
      if (r.status === "PRESENT") present++;
      else if (r.status === "LATE") late++;
      else if (r.status === "ABSENT") absent++;
      else unmarked++;
    }
    return { total: roster.length, present, late, absent, unmarked };
  }, [roster]);

  const handleSave = async () => {
    if (!selectedClassId || !date) return;
    const toSave = roster.filter((r) => r.status !== null);
    if (toSave.length === 0) {
      showToast("Mark at least one student before saving", "info");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId: selectedClassId,
          subjectId: selectedSubjectId || null,
          date,
          records: toSave.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            notes: r.notes,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save attendance");
      showToast(`Saved attendance for ${data.savedCount} student(s)`);
      loadRoster();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const statusBadgeVariant = (status: AttendanceStatus) => {
    if (status === "PRESENT") return "success";
    if (status === "LATE") return "warning";
    return "danger";
  };

  const inputClass =
    "w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-colors";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-400 mb-1">
            {role === "ADMIN" ? "Admin portal" : "Educator portal"}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Attendance
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Record daily attendance and review per-student attendance rates.
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-full border border-slate-200/80 bg-white shrink-0 w-fit">
          <button
            type="button"
            onClick={() => setTab("mark")}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
              tab === "mark"
                ? "bg-slate-950 text-white"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            Take attendance
          </button>
          <button
            type="button"
            onClick={() => setTab("history")}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
              tab === "history"
                ? "bg-slate-950 text-white"
                : "text-slate-600 hover:text-slate-950"
            }`}
          >
            Records & summary
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-white grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            Class
          </label>
          <select
            value={selectedClassId}
            disabled={loadingClasses || classes.length === 0}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              setSelectedSubjectId("");
            }}
            className={inputClass}
          >
            {classes.length === 0 && <option value="">No classes available</option>}
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            Subject
          </label>
          <select
            value={selectedSubjectId}
            disabled={subjects.length === 0}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className={inputClass}
          >
            <option value="">Class-wide</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        {tab === "mark" ? (
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                From
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                To
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        )}
      </div>

      {/* Empty state if no classes */}
      {!loadingClasses && classes.length === 0 ? (
        <div className="p-12 rounded-2xl border border-slate-200/80 bg-white text-center space-y-2">
          <CalendarCheck className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-900">No classes assigned yet</p>
          <p className="text-xs text-slate-500">
            {role === "ADMIN"
              ? "Create a class batch first to start tracking attendance."
              : "Ask an administrator to assign you to a class or subject."}
          </p>
        </div>
      ) : tab === "mark" ? (
        <div className="space-y-4">
          {/* Summary + Bulk Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full border border-slate-200 bg-white text-slate-700 font-medium">
                {summary.total} enrolled
              </span>
              <span className="px-2.5 py-1 rounded-full border border-emerald-200/70 bg-emerald-50/70 text-emerald-700 font-medium">
                {summary.present} present
              </span>
              <span className="px-2.5 py-1 rounded-full border border-amber-200/70 bg-amber-50/70 text-amber-700 font-medium">
                {summary.late} late
              </span>
              <span className="px-2.5 py-1 rounded-full border border-rose-200/70 bg-rose-50/70 text-rose-700 font-medium">
                {summary.absent} absent
              </span>
              {summary.unmarked > 0 && (
                <span className="px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 text-slate-500 font-medium">
                  {summary.unmarked} unmarked
                </span>
              )}
            </div>

            {roster.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => markAll("PRESENT")}
                  className="px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
                >
                  All present
                </button>
                <button
                  type="button"
                  onClick={() => markAll("ABSENT")}
                  className="px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
                >
                  All absent
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-medium transition-colors disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving…" : "Save attendance"}
                </button>
              </div>
            )}
          </div>

          {/* Roster Table */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            {loadingRoster ? (
              <div className="p-10 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Loading roster…
              </div>
            ) : roster.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Users className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-sm font-medium text-slate-900">
                  No students enrolled in this class
                </p>
                <p className="text-xs text-slate-500">
                  Enroll students to start taking daily attendance.
                </p>
                {role === "ADMIN" && (
                  <Link
                    href="/admin/students"
                    className="inline-block mt-2 px-4 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
                  >
                    Manage students
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                      <th className="py-3 px-5">Student</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roster.map((row) => (
                      <tr key={row.studentId} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-5">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-900">
                              {row.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {row.studentCode ? `${row.studentCode} · ` : ""}
                              {row.email}
                            </p>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="inline-flex items-center p-0.5 rounded-full border border-slate-200/80 bg-slate-50">
                            {(
                              [
                                {
                                  key: "PRESENT" as const,
                                  label: "Present",
                                  icon: Check,
                                  active: "bg-emerald-600 text-white",
                                },
                                {
                                  key: "LATE" as const,
                                  label: "Late",
                                  icon: Clock,
                                  active: "bg-amber-500 text-white",
                                },
                                {
                                  key: "ABSENT" as const,
                                  label: "Absent",
                                  icon: X,
                                  active: "bg-rose-600 text-white",
                                },
                              ]
                            ).map(({ key, label, icon: Icon, active }) => (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setStudentStatus(row.studentId, key)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                                  row.status === key
                                    ? active
                                    : "text-slate-500 hover:text-slate-900"
                                }`}
                              >
                                <Icon className="w-3 h-3" />
                                <span>{label}</span>
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-5 min-w-[200px]">
                          <input
                            type="text"
                            value={row.notes}
                            onChange={(e) =>
                              setStudentNotes(row.studentId, e.target.value)
                            }
                            placeholder="Optional note…"
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Student Summary Table */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-950">
                Per-student summary
              </h3>
              <span className="text-[11px] text-slate-400">
                {studentSummaries.length} student(s)
              </span>
            </div>

            {loadingHistory ? (
              <div className="p-10 text-center text-xs text-slate-400">
                Loading summary…
              </div>
            ) : studentSummaries.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No attendance records match the current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                      <th className="py-3 px-5">Student</th>
                      <th className="py-3 px-4">Present</th>
                      <th className="py-3 px-4">Late</th>
                      <th className="py-3 px-4">Absent</th>
                      <th className="py-3 px-5">Attendance rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {studentSummaries.map((s) => (
                      <tr key={s.studentId} className="hover:bg-slate-50/50">
                        <td className="py-3 px-5">
                          <p className="font-medium text-slate-900">{s.name}</p>
                          <p className="text-[11px] text-slate-400">{s.email}</p>
                        </td>
                        <td className="py-3 px-4 text-emerald-700 font-medium">
                          {s.present}
                        </td>
                        <td className="py-3 px-4 text-amber-700 font-medium">
                          {s.late}
                        </td>
                        <td className="py-3 px-4 text-rose-700 font-medium">
                          {s.absent}
                        </td>
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-2.5 max-w-[180px]">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  s.rate >= 75 ? "bg-slate-950" : "bg-amber-500"
                                }`}
                                style={{ width: `${s.rate}%` }}
                              />
                            </div>
                            <span className="font-medium text-slate-900 w-9 text-right">
                              {s.rate}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Entries Log */}
          <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-950">
                Recent entries
              </h3>
              <span className="text-[11px] text-slate-400">
                {historyRecords.length} record(s)
              </span>
            </div>

            {historyRecords.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No records yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-medium text-slate-400">
                      <th className="py-3 px-5">Date</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Class / Subject</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {historyRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-5 font-mono text-[11px] text-slate-600">
                          {rec.date}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {rec.student.name}
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {rec.class.name}
                          {rec.subject ? ` · ${rec.subject.code}` : " · Class-wide"}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={statusBadgeVariant(rec.status)} size="sm">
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
      )}
    </div>
  );
}
