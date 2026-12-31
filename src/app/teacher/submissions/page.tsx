"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/context/ToastContext";
import {
  Award,
  Search,
  Download,
  CheckCircle,
  Clock,
  Filter,
  FileText,
  MessageSquare,
} from "lucide-react";
import { formatDateTime, formatDate, formatFileSize } from "@/lib/utils";

export default function TeacherSubmissionsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>("all");

  // Grading Modal State
  const [gradingSubmission, setGradingSubmission] = useState<any>(null);
  const [marks, setMarks] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [savingGrade, setSavingGrade] = useState(false);

  const { showToast } = useToast();

  const fetchAssignments = async () => {
    try {
      const res = await fetch("/api/assignments");
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments || []);
      }
    } catch {
      // ignore
    }
  };

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/dashboard/stats");
      if (res.ok) {
        const data = await res.json();
        // Flatten submissions or query assignment submissions
        const subs = data.recentSubmissions || [];
        setSubmissions(subs);
      }
    } catch {
      showToast("Failed to load submissions", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubmissionsForAssignment = async (assignId: string) => {
    if (assignId === "all") {
      fetchSubmissions();
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(`/api/assignments/${assignId}/submissions`);
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data.submissions || []);
      }
    } catch {
      showToast("Failed to load submissions for assignment", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
    fetchSubmissions();
  }, []);

  const openGradingModal = (sub: any) => {
    setGradingSubmission(sub);
    setMarks(sub.gradeMarks !== null && sub.gradeMarks !== undefined ? String(sub.gradeMarks) : "");
    setFeedback(sub.gradeFeedback || "");
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSubmission) return;

    if (marks === "" || isNaN(Number(marks))) {
      showToast("Please enter a valid numeric mark score", "error");
      return;
    }

    setSavingGrade(true);
    try {
      const res = await fetch(`/api/submissions/${gradingSubmission.id}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marks: parseFloat(marks), feedback }),
      });

      const data = await res.json();
      if (res.ok) {
        showToast("Grade and feedback saved! Student has been notified.");
        setGradingSubmission(null);
        if (selectedAssignmentId !== "all") {
          fetchSubmissionsForAssignment(selectedAssignmentId);
        } else {
          fetchSubmissions();
        }
      } else {
        showToast(data.error || "Failed to grade submission", "error");
      }
    } catch {
      showToast("Error saving grade", "error");
    } finally {
      setSavingGrade(false);
    }
  };

  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Grading Desk & Submissions</h1>
          <p className="text-xs text-slate-500 mt-1">
            Review student files, assess deliverables, enter scores, and provide constructive feedback.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-700 shrink-0">Filter by Assignment:</span>
            <select
              value={selectedAssignmentId}
              onChange={(e) => {
                setSelectedAssignmentId(e.target.value);
                fetchSubmissionsForAssignment(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-80"
            >
              <option value="all">All Assignments (Recent Submissions)</option>
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.subject?.name})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Submissions Table */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Assignment / Task</th>
                  <th className="py-3.5 px-4">Submitted File</th>
                  <th className="py-3.5 px-4">Submitted Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Grade Score</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      Loading student submissions...
                    </td>
                  </tr>
                ) : submissions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No student submissions found for this assignment filter.
                    </td>
                  </tr>
                ) : (
                  submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              sub.student?.avatarUrl ||
                              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                                sub.student?.name || "Student"
                              )}`
                            }
                            alt={sub.student?.name}
                            className="w-8 h-8 rounded-full border border-slate-200 object-cover"
                          />
                          <div>
                            <p className="font-bold text-slate-900">{sub.student?.name}</p>
                            <p className="text-[11px] text-slate-400">{sub.student?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800 max-w-xs truncate">
                        {sub.assignment?.title}
                      </td>
                      <td className="py-3.5 px-4">
                        {sub.fileUrl ? (
                          <a
                            href={sub.fileUrl}
                            download={sub.fileName}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span className="max-w-[120px] truncate">{sub.fileName || "Download"}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400 italic">Text submission</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {formatDateTime(sub.submittedAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant={
                            sub.status === "GRADED"
                              ? "success"
                              : sub.status === "LATE"
                              ? "danger"
                              : "warning"
                          }
                          size="sm"
                        >
                          {sub.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        {sub.gradeMarks !== null && sub.gradeMarks !== undefined ? (
                          <span className="font-mono font-bold text-emerald-600">
                            {sub.gradeMarks} / {sub.assignment?.maxMarks || 100}
                          </span>
                        ) : (
                          <span className="text-slate-400">Ungraded</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => openGradingModal(sub)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all shadow-sm"
                        >
                          {sub.status === "GRADED" ? "Update Grade" : "Enter Grade"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Grading Modal */}
        {gradingSubmission && (
          <Modal
            isOpen={!!gradingSubmission}
            onClose={() => setGradingSubmission(null)}
            title="Grade Submission"
            description={`Student: ${gradingSubmission.student?.name} • Task: ${gradingSubmission.assignment?.title}`}
            maxWidth="md"
          >
            <form onSubmit={handleSaveGrade} className="space-y-4">
              {/* Submission details review */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Submitted at:</span>
                  <span className="font-semibold text-slate-800">
                    {formatDateTime(gradingSubmission.submittedAt)}
                  </span>
                </div>

                {gradingSubmission.fileUrl && (
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                    <span className="text-slate-500">Attachment:</span>
                    <a
                      href={gradingSubmission.fileUrl}
                      download={gradingSubmission.fileName}
                      className="font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {gradingSubmission.fileName}
                    </a>
                  </div>
                )}

                {gradingSubmission.comments && (
                  <div className="pt-1 border-t border-slate-200">
                    <span className="text-slate-500 block mb-0.5">Student Notes:</span>
                    <p className="text-slate-700 italic bg-white p-2 rounded-lg border border-slate-200/60">
                      "{gradingSubmission.comments}"
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Marks Awarded (Max: {gradingSubmission.assignment?.maxMarks || 100}) *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={gradingSubmission.assignment?.maxMarks || 100}
                  required
                  value={marks}
                  onChange={(e) => setMarks(e.target.value)}
                  placeholder="e.g. 92.5"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Personalized Teacher Feedback & Comments
                </label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Constructive feedback, highlights of student code/essay, areas for improvement..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setGradingSubmission(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGrade}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  {savingGrade ? "Submitting Grade..." : "Save Grade & Notify Student"}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </DashboardLayout>
  );
}
