"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/context/ToastContext";
import {
  FileCheck,
  Search,
  Upload,
  Download,
  Clock,
  Award,
  CheckCircle,
  FileText,
  AlertCircle,
} from "lucide-react";
import { formatDate, formatDateTime, getDeadlineStatus, formatFileSize } from "@/lib/utils";

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<"ALL" | "PENDING" | "SUBMITTED" | "GRADED">("ALL");

  // Submission Modal State
  const [activeAssignment, setActiveAssignment] = useState<any>(null);
  const [submissionFile, setSubmissionFile] = useState<File | null>(null);
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Detail / Feedback Modal State
  const [viewingAssignment, setViewingAssignment] = useState<any>(null);

  const { showToast } = useToast();

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/assignments");
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments || []);
      }
    } catch {
      showToast("Failed to load assignments", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const handleFileUploadAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAssignment) return;

    if (!submissionFile && !comments) {
      showToast("Please select a file or enter remarks", "error");
      return;
    }

    setSubmitting(true);
    try {
      let fileUrl = "";
      let fileName = "";
      let fileSize = 0;

      if (submissionFile) {
        const uploadForm = new FormData();
        uploadForm.append("file", submissionFile);

        const uploadRes = await fetch("/api/materials/upload", {
          method: "POST",
          body: uploadForm,
        });

        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          showToast(uploadData.error || "File upload failed", "error");
          setSubmitting(false);
          return;
        }

        fileUrl = uploadData.fileUrl;
        fileName = uploadData.fileName;
        fileSize = uploadData.fileSize;
      }

      const res = await fetch(`/api/assignments/${activeAssignment.id}/submissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileUrl,
          fileName,
          fileSize,
          comments,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showToast("Assignment submitted successfully!");
        setActiveAssignment(null);
        setSubmissionFile(null);
        setComments("");
        fetchAssignments();
      } else {
        showToast(data.error || "Submission failed", "error");
      }
    } catch {
      showToast("Network error submitting assignment", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredAssignments = assignments.filter((assign) => {
    const sub = assign.submissions?.[0];
    const isSubmitted = !!sub;
    const isGraded = sub?.status === "GRADED";

    if (statusTab === "PENDING" && isSubmitted) return false;
    if (statusTab === "SUBMITTED" && (!isSubmitted || isGraded)) return false;
    if (statusTab === "GRADED" && !isGraded) return false;

    if (search) {
      const q = search.toLowerCase();
      return (
        assign.title.toLowerCase().includes(q) ||
        assign.subject?.name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">My Assignments</h1>
          <p className="text-xs text-slate-500 mt-1">
            Submit coursework, track upcoming deadlines, and view instructor scores and feedback.
          </p>
        </div>

        {/* Status Tabs & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white border border-slate-200 shadow-sm w-full sm:w-auto">
            {(["ALL", "PENDING", "SUBMITTED", "GRADED"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusTab(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  statusTab === tab
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-72 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
          </div>
        </div>

        {/* Assignments Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))
          ) : filteredAssignments.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              No assignments found matching this filter.
            </div>
          ) : (
            filteredAssignments.map((assign) => {
              const submission = assign.submissions?.[0];
              const isSubmitted = !!submission;
              const isGraded = submission?.status === "GRADED";
              const deadline = getDeadlineStatus(assign.dueDate, isSubmitted);

              return (
                <div
                  key={assign.id}
                  className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-200">
                        {assign.subject?.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${deadline.color}`}
                      >
                        <Clock className="w-3 h-3" />
                        {deadline.label}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-base text-slate-900 leading-snug mb-1">
                      {assign.title}
                    </h3>

                    {assign.instructions && (
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                        {assign.instructions}
                      </p>
                    )}

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-400">Due Date:</span>
                      <span className="font-semibold text-slate-700">{formatDate(assign.dueDate)}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs mt-1">
                      <span className="text-slate-400">Points:</span>
                      <span className="font-mono font-bold text-slate-800">{assign.maxMarks} max</span>
                    </div>

                    {/* Graded Result Highlight */}
                    {isGraded && (
                      <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                            Evaluated Score
                          </span>
                          <span className="font-mono font-extrabold text-sm text-emerald-800">
                            {submission.gradeMarks} / {assign.maxMarks} pts (
                            {Math.round((submission.gradeMarks / assign.maxMarks) * 100)}%)
                          </span>
                        </div>
                        <Award className="w-5 h-5 text-emerald-600" />
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setViewingAssignment(assign)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold"
                    >
                      Instructions
                    </button>

                    <button
                      onClick={() => {
                        setActiveAssignment(assign);
                        setComments(submission?.comments || "");
                      }}
                      className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 ${
                        isGraded
                          ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          : isSubmitted
                          ? "bg-amber-600 hover:bg-amber-700 text-white"
                          : "bg-indigo-600 hover:bg-indigo-700 text-white"
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {isGraded ? "Resubmit Work" : isSubmitted ? "Update Submission" : "Submit Assignment"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Submit Assignment Modal */}
        {activeAssignment && (
          <Modal
            isOpen={!!activeAssignment}
            onClose={() => setActiveAssignment(null)}
            title={`Submit: ${activeAssignment.title}`}
            description={`Subject: ${activeAssignment.subject?.name} • Due: ${formatDate(activeAssignment.dueDate)}`}
          >
            <form onSubmit={handleFileUploadAndSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Upload Assignment File (PDF, DOCX, Code ZIP, Images)
                </label>
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-indigo-400 transition-colors">
                  <input
                    type="file"
                    onChange={(e) => setSubmissionFile(e.target.files?.[0] || null)}
                    className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  <p className="text-[11px] text-slate-400 mt-2">
                    {submissionFile ? `Selected: ${submissionFile.name} (${formatFileSize(submissionFile.size)})` : "Max file size: 25MB"}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Comments & Remarks for Instructor
                </label>
                <textarea
                  rows={3}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Notes about your implementation, test cases executed, citations..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveAssignment(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  {submitting ? "Uploading Submission..." : "Confirm & Submit"}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {/* View Instructions & Evaluation Modal */}
        {viewingAssignment && (
          <Modal
            isOpen={!!viewingAssignment}
            onClose={() => setViewingAssignment(null)}
            title={viewingAssignment.title}
            description={`Subject: ${viewingAssignment.subject?.name}`}
          >
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Deadline:</span>
                  <span className="font-semibold text-slate-800">{formatDateTime(viewingAssignment.dueDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Maximum Points:</span>
                  <span className="font-bold text-slate-800">{viewingAssignment.maxMarks} marks</span>
                </div>
                {viewingAssignment.attachmentName && (
                  <div className="flex justify-between pt-1 border-t border-slate-200">
                    <span className="text-slate-500">Starter Attachment:</span>
                    <a
                      href={viewingAssignment.attachmentUrl}
                      download={viewingAssignment.attachmentName}
                      className="font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> {viewingAssignment.attachmentName}
                    </a>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Assignment Instructions
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-white p-3 rounded-xl border border-slate-200">
                  {viewingAssignment.instructions || viewingAssignment.description || "No specific instructions provided."}
                </p>
              </div>

              {/* Teacher Feedback if Graded */}
              {viewingAssignment.submissions?.[0]?.status === "GRADED" && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                      Teacher Grade & Evaluation
                    </h5>
                    <span className="font-mono font-bold text-sm text-emerald-900">
                      Score: {viewingAssignment.submissions[0].gradeMarks} / {viewingAssignment.maxMarks}
                    </span>
                  </div>
                  {viewingAssignment.submissions[0].gradeFeedback && (
                    <p className="text-xs text-emerald-800 italic">
                      "{viewingAssignment.submissions[0].gradeFeedback}"
                    </p>
                  )}
                </div>
              )}
            </div>
          </Modal>
        )}
      </div>
    </DashboardLayout>
  );
}
