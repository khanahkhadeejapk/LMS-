"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import {
  FileCheck,
  Plus,
  Search,
  Calendar,
  Users,
  Award,
  Trash2,
  Clock,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { formatDate, getDeadlineStatus } from "@/lib/utils";

export default function TeacherAssignmentsPage() {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [deletingAssignment, setDeletingAssignment] = useState<any>(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    instructions: "",
    subjectId: "",
    classId: "",
    dueDate: "",
    maxMarks: "100",
    status: "PUBLISHED",
  });
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);

      const res = await fetch(`/api/assignments?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments || []);
      }
    } catch {
      showToast("Failed to fetch assignments", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchAcademicData = async () => {
    try {
      const [subjRes, clsRes] = await Promise.all([
        fetch("/api/subjects"),
        fetch("/api/classes"),
      ]);
      if (subjRes.ok) {
        const sData = await subjRes.json();
        const subs = sData.subjects || [];
        setSubjects(subs);
        if (subs.length > 0 && !formData.subjectId) {
          setFormData((prev) => ({
            ...prev,
            subjectId: subs[0].id,
            classId: subs[0].classId || "",
          }));
        }
      }
      if (clsRes.ok) {
        const cData = await clsRes.json();
        setClasses(cData.classes || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchAssignments();
    fetchAcademicData();
  }, []);

  const handleSubjectChange = (subjId: string) => {
    const selectedSub = subjects.find((s) => s.id === subjId);
    setFormData((prev) => ({
      ...prev,
      subjectId: subjId,
      classId: selectedSub?.classId || prev.classId,
    }));
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.subjectId || !formData.dueDate) {
      showToast("Please fill in required fields", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok) {
        showToast("Assignment published and students notified!");
        setShowAddModal(false);
        setFormData({
          title: "",
          description: "",
          instructions: "",
          subjectId: subjects[0]?.id || "",
          classId: subjects[0]?.classId || "",
          dueDate: "",
          maxMarks: "100",
          status: "PUBLISHED",
        });
        fetchAssignments();
      } else {
        showToast(data.error || "Failed to create assignment", "error");
      }
    } catch {
      showToast("Error creating assignment", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingAssignment) return;
    try {
      const res = await fetch(`/api/assignments/${deletingAssignment.id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Assignment deleted");
        setDeletingAssignment(null);
        fetchAssignments();
      } else {
        showToast("Failed to delete", "error");
      }
    } catch {
      showToast("Network error", "error");
    }
  };

  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Assignment Management</h1>
            <p className="text-xs text-slate-500 mt-1">
              Create homework tasks, set submission deadlines, and review student progress.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Create Assignment
          </button>
        </div>

        {/* Search */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchAssignments();
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assignments by title..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </form>
        </div>

        {/* Assignments Table */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Assignment Title</th>
                  <th className="py-3.5 px-4">Subject & Class</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4">Max Marks</th>
                  <th className="py-3.5 px-4">Submissions</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Loading assignments...
                    </td>
                  </tr>
                ) : assignments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No assignments published yet. Click "Create Assignment" to post coursework.
                    </td>
                  </tr>
                ) : (
                  assignments.map((assign) => {
                    const deadline = getDeadlineStatus(assign.dueDate);
                    return (
                      <tr key={assign.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {assign.title}
                          {assign.instructions && (
                            <p className="text-[11px] text-slate-400 font-normal line-clamp-1 mt-0.5">
                              {assign.instructions}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-800">{assign.subject?.name}</p>
                          <p className="text-[11px] text-slate-400">{assign.class?.name}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${deadline.color}`}>
                            <Clock className="w-3 h-3" />
                            {formatDate(assign.dueDate)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                          {assign.maxMarks} pts
                        </td>
                        <td className="py-3.5 px-4">
                          <Link
                            href={`/teacher/submissions?assignmentId=${assign.id}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold transition-colors"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>{assign._count?.submissions || 0} Submissions</span>
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/teacher/submissions?assignmentId=${assign.id}`}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] transition-colors"
                            >
                              Grade
                            </Link>
                            <button
                              onClick={() => setDeletingAssignment(assign)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                              title="Delete Assignment"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create Assignment Modal */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Create New Assignment"
          description="Design a coursework assignment with instructions, points, and deadlines."
        >
          <form onSubmit={handleCreateAssignment} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Assignment Title *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Problem Set 4: Graph Search Algorithms"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject *</label>
                <select
                  required
                  value={formData.subjectId}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Class Cohort *</label>
                <select
                  required
                  value={formData.classId}
                  onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Submission Deadline *</label>
                <input
                  type="date"
                  required
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Maximum Points (Marks) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="1000"
                  value={formData.maxMarks}
                  onChange={(e) => setFormData({ ...formData, maxMarks: e.target.value })}
                  placeholder="100"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Instructions for Students</label>
              <textarea
                rows={3}
                value={formData.instructions}
                onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                placeholder="Submission formatting guidelines, deliverables, rubric details..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
              >
                {submitting ? "Publishing..." : "Publish Assignment"}
              </button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirm */}
        <ConfirmDialog
          isOpen={!!deletingAssignment}
          onClose={() => setDeletingAssignment(null)}
          onConfirm={handleDelete}
          title="Delete Assignment?"
          message={`Are you sure you want to delete '${deletingAssignment?.title}'? All submissions and grades for this assignment will also be removed.`}
          confirmText="Delete"
          isDestructive={true}
        />
      </div>
    </DashboardLayout>
  );
}
