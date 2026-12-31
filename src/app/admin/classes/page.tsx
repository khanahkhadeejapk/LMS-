"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import {
  Layers,
  Plus,
  Search,
  Users,
  FolderKanban,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

export default function AdminClassesPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showRosterModal, setShowRosterModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<any>(null);
  const [deletingClass, setDeletingClass] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: "",
    courseId: "",
    academicYear: "2024-2025",
    description: "",
    status: "ACTIVE",
  });
  const [selectedStudentToEnroll, setSelectedStudentToEnroll] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchClasses = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      const res = await fetch(`/api/classes?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setClasses(data.classes || []);
      }
    } catch {
      showToast("Failed to fetch classes", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchCoursesAndStudents = async () => {
    try {
      const [coursesRes, studentsRes] = await Promise.all([
        fetch("/api/courses"),
        fetch("/api/users?role=STUDENT&limit=100"),
      ]);
      if (coursesRes.ok) {
        const cData = await coursesRes.json();
        setCourses(cData.courses || []);
        if (cData.courses?.[0]?.id && !formData.courseId) {
          setFormData((prev) => ({ ...prev, courseId: cData.courses[0].id }));
        }
      }
      if (studentsRes.ok) {
        const sData = await studentsRes.json();
        setAllStudents(sData.users || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchClasses();
    fetchCoursesAndStudents();
  }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Class batch created successfully!");
        setShowAddModal(false);
        setFormData({
          name: "",
          courseId: courses[0]?.id || "",
          academicYear: "2024-2025",
          description: "",
          status: "ACTIVE",
        });
        fetchClasses();
      } else {
        showToast(data.error || "Failed to create class", "error");
      }
    } catch {
      showToast("Error creating class", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const openRoster = async (cls: any) => {
    try {
      const res = await fetch(`/api/classes/${cls.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedClass(data.class);
        setShowRosterModal(true);
      }
    } catch {
      showToast("Failed to load class roster", "error");
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentToEnroll || !selectedClass) return;

    try {
      const res = await fetch(`/api/classes/${selectedClass.id}/enrollments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: selectedStudentToEnroll }),
      });
      if (res.ok) {
        showToast("Student enrolled successfully!");
        setSelectedStudentToEnroll("");
        openRoster(selectedClass);
        fetchClasses();
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to enroll student", "error");
      }
    } catch {
      showToast("Error enrolling student", "error");
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!selectedClass) return;
    try {
      const res = await fetch(`/api/classes/${selectedClass.id}/enrollments`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId }),
      });
      if (res.ok) {
        showToast("Student removed from class");
        openRoster(selectedClass);
        fetchClasses();
      }
    } catch {
      showToast("Failed to remove student", "error");
    }
  };

  const handleDeleteClass = async () => {
    if (!deletingClass) return;
    try {
      const res = await fetch(`/api/classes/${deletingClass.id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Class deleted successfully");
        setDeletingClass(null);
        fetchClasses();
      }
    } catch {
      showToast("Failed to delete class", "error");
    }
  };

  return (
    <DashboardLayout allowedRoles={["ADMIN"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Class Batches & Sections</h1>
            <p className="text-xs text-slate-500 mt-1">
              Organize student cohorts, section enrollments, and academic terms.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Create Class Batch
          </button>
        </div>

        {/* Search */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchClasses();
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search classes by name or description..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </form>
        </div>

        {/* Classes Table */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Class / Section Name</th>
                  <th className="py-3.5 px-4">Parent Course</th>
                  <th className="py-3.5 px-4">Academic Year</th>
                  <th className="py-3.5 px-4">Enrolled Students</th>
                  <th className="py-3.5 px-4">Subjects</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Loading classes...
                    </td>
                  </tr>
                ) : classes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No classes found. Create one to organize your students.
                    </td>
                  </tr>
                ) : (
                  classes.map((cls) => (
                    <tr key={cls.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {cls.name}
                        {cls.description && (
                          <p className="text-[11px] text-slate-400 font-normal mt-0.5">{cls.description}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-indigo-600 font-semibold">
                        {cls.course?.title || "N/A"}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono">
                        {cls.academicYear}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => openRoster(cls)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold transition-colors"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>{cls._count?.enrollments || 0} Students</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                          <FolderKanban className="w-3.5 h-3.5" />
                          {cls._count?.subjects || 0} Subjects
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openRoster(cls)}
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px] transition-colors"
                          >
                            Manage Roster
                          </button>
                          <button
                            onClick={() => setDeletingClass(cls)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                            title="Delete Class"
                          >
                            <Trash2 className="w-4 h-4" />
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

        {/* Create Class Modal */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Create New Class Batch"
          description="Establish a new student cohort associated with a curriculum course."
        >
          <form onSubmit={handleCreateClass} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Class / Section Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. CSE Batch 2024 - Section Alpha"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Parent Course *</label>
                <select
                  required
                  value={formData.courseId}
                  onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Academic Year *</label>
                <input
                  type="text"
                  required
                  value={formData.academicYear}
                  onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  placeholder="2024-2025"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Section notes, schedule, or room details..."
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
                {submitting ? "Creating..." : "Create Class Batch"}
              </button>
            </div>
          </form>
        </Modal>

        {/* Manage Roster Modal */}
        {selectedClass && (
          <Modal
            isOpen={showRosterModal}
            onClose={() => setShowRosterModal(false)}
            title={`Class Roster: ${selectedClass.name}`}
            description={`${selectedClass.course?.title} • ${selectedClass.academicYear}`}
            maxWidth="xl"
          >
            <div className="space-y-6">
              {/* Enroll student form */}
              <form onSubmit={handleEnrollStudent} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex gap-2 items-center">
                <select
                  value={selectedStudentToEnroll}
                  onChange={(e) => setSelectedStudentToEnroll(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select a student to enroll in this class...</option>
                  {allStudents
                    .filter((s) => !selectedClass.enrollments?.some((e: any) => e.student.id === s.id))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.email}) - {s.studentProfile?.studentId || "No ID"}
                      </option>
                    ))}
                </select>
                <button
                  type="submit"
                  disabled={!selectedStudentToEnroll}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                >
                  <UserPlus className="w-4 h-4" /> Enroll
                </button>
              </form>

              {/* Enrolled Students list */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                  <span>Enrolled Students ({selectedClass.enrollments?.length || 0})</span>
                </h4>

                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto border border-slate-200 rounded-xl">
                  {selectedClass.enrollments?.length === 0 ? (
                    <p className="p-4 text-center text-xs text-slate-400">
                      No students currently enrolled in this class batch.
                    </p>
                  ) : (
                    selectedClass.enrollments?.map((enr: any) => (
                      <div
                        key={enr.student.id}
                        className="p-3 flex items-center justify-between hover:bg-slate-50/60 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              enr.student.avatarUrl ||
                              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                                enr.student.name
                              )}`
                            }
                            alt={enr.student.name}
                            className="w-8 h-8 rounded-full border border-slate-200 object-cover"
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-900">{enr.student.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {enr.student.studentProfile?.studentId || enr.student.email}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleRemoveStudent(enr.student.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Remove student from class"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </Modal>
        )}

        {/* Delete Confirm Dialog */}
        <ConfirmDialog
          isOpen={!!deletingClass}
          onClose={() => setDeletingClass(null)}
          onConfirm={handleDeleteClass}
          title="Delete Class Batch?"
          message={`Are you sure you want to delete ${deletingClass?.name}? All associated subjects and enrollments will be affected.`}
          confirmText="Delete"
          isDestructive={true}
        />
      </div>
    </DashboardLayout>
  );
}
