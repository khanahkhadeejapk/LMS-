"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import {
  FolderKanban,
  Plus,
  Search,
  Users,
  Edit2,
  Trash2,
  FileText,
  FileCheck,
} from "lucide-react";

export default function AdminSubjectsPage() {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<any>(null);
  const [deletingSubject, setDeletingSubject] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    classId: "",
    teacherId: "",
    status: "ACTIVE",
  });
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      const res = await fetch(`/api/subjects?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setSubjects(data.subjects || []);
      }
    } catch {
      showToast("Failed to fetch subjects", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchClassesAndTeachers = async () => {
    try {
      const [clsRes, teaRes] = await Promise.all([
        fetch("/api/classes"),
        fetch("/api/users?role=TEACHER&limit=100"),
      ]);
      if (clsRes.ok) {
        const cData = await clsRes.json();
        setClasses(cData.classes || []);
        if (cData.classes?.[0]?.id && !formData.classId) {
          setFormData((prev) => ({ ...prev, classId: cData.classes[0].id }));
        }
      }
      if (teaRes.ok) {
        const tData = await teaRes.json();
        setTeachers(tData.users || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchSubjects();
    fetchClassesAndTeachers();
  }, []);

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingSubject ? `/api/subjects/${editingSubject.id}` : "/api/subjects";
      const method = editingSubject ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok) {
        showToast(editingSubject ? "Subject updated!" : "Subject created successfully!");
        setShowAddModal(false);
        setEditingSubject(null);
        setFormData({
          name: "",
          code: "",
          description: "",
          classId: classes[0]?.id || "",
          teacherId: "",
          status: "ACTIVE",
        });
        fetchSubjects();
      } else {
        showToast(data.error || "Failed to save subject", "error");
      }
    } catch {
      showToast("Error saving subject", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingSubject) return;
    try {
      const res = await fetch(`/api/subjects/${deletingSubject.id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Subject deleted successfully");
        setDeletingSubject(null);
        fetchSubjects();
      } else {
        showToast("Failed to delete subject", "error");
      }
    } catch {
      showToast("Network error", "error");
    }
  };

  return (
    <DashboardLayout allowedRoles={["ADMIN"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Academic Subjects</h1>
            <p className="text-xs text-slate-500 mt-1">
              Curriculum disciplines, course topics, and faculty instructor assignments.
            </p>
          </div>
          <button
            onClick={() => {
              setEditingSubject(null);
              setFormData({
                name: "",
                code: "",
                description: "",
                classId: classes[0]?.id || "",
                teacherId: "",
                status: "ACTIVE",
              });
              setShowAddModal(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Create Subject
          </button>
        </div>

        {/* Search */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchSubjects();
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subjects by name, code, or description..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </form>
        </div>

        {/* Subjects Table */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Subject Name & Code</th>
                  <th className="py-3.5 px-4">Class Batch</th>
                  <th className="py-3.5 px-4">Assigned Instructor</th>
                  <th className="py-3.5 px-4">Materials</th>
                  <th className="py-3.5 px-4">Assignments</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Loading subjects...
                    </td>
                  </tr>
                ) : subjects.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No subjects configured yet.
                    </td>
                  </tr>
                ) : (
                  subjects.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-lg bg-teal-50 text-teal-700 border border-teal-200">
                            {sub.code}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900">{sub.name}</p>
                            {sub.description && (
                              <p className="text-[11px] text-slate-400 font-normal line-clamp-1">{sub.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {sub.class?.name || "N/A"}
                      </td>
                      <td className="py-3.5 px-4">
                        {sub.teacher ? (
                          <div className="flex items-center gap-2">
                            <img
                              src={
                                sub.teacher.avatarUrl ||
                                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                                  sub.teacher.name
                                )}`
                              }
                              alt={sub.teacher.name}
                              className="w-6 h-6 rounded-full border border-slate-200 object-cover"
                            />
                            <span className="font-semibold text-slate-900">{sub.teacher.name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold">
                          <FileText className="w-3.5 h-3.5" />
                          {sub._count?.materials || 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold">
                          <FileCheck className="w-3.5 h-3.5" />
                          {sub._count?.assignments || 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setEditingSubject(sub);
                              setFormData({
                                name: sub.name,
                                code: sub.code,
                                description: sub.description || "",
                                classId: sub.classId,
                                teacherId: sub.teacherId || "",
                                status: sub.status,
                              });
                              setShowAddModal(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors"
                            title="Edit Subject"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingSubject(sub)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                            title="Delete Subject"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create/Edit Subject Modal */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title={editingSubject ? "Edit Subject" : "Create New Subject"}
          description="Define course subject code, assigned class batch, and faculty instructor."
        >
          <form onSubmit={handleCreateOrUpdate} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Data Structures & Algorithms"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject Code *</label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="e.g. CS-201"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Class / Batch *</label>
                <select
                  required
                  value={formData.classId}
                  onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.academicYear})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Instructor</label>
                <select
                  value={formData.teacherId}
                  onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Unassigned</option>
                  {teachers.map((tea) => (
                    <option key={tea.id} value={tea.id}>
                      {tea.name} ({tea.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description / Syllabus Overview</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Key topics, lecture modules, prerequisites..."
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
                {submitting ? "Saving..." : editingSubject ? "Update Subject" : "Create Subject"}
              </button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirm Dialog */}
        <ConfirmDialog
          isOpen={!!deletingSubject}
          onClose={() => setDeletingSubject(null)}
          onConfirm={handleDelete}
          title="Delete Subject?"
          message={`Are you sure you want to delete ${deletingSubject?.name}? Associated materials and assignments will be impacted.`}
          confirmText="Delete"
          isDestructive={true}
        />
      </div>
    </DashboardLayout>
  );
}
