"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import {
  GraduationCap,
  Search,
  Plus,
  UserCheck,
  UserX,
  Eye,
  Filter,
  RefreshCw,
  Mail,
  Phone,
  Calendar,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [toggleStudent, setToggleStudent] = useState<any>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    studentId: "",
    gradeLevel: "Sophomore (Year 2)",
    classId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        role: "STUDENT",
        page: page.toString(),
        limit: "15",
      });
      if (search) params.append("search", search);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const res = await fetch(`/api/users?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setStudents(data.users || []);
        setTotalPages(data.pagination?.pages || 1);
      }
    } catch {
      showToast("Failed to load students", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const res = await fetch("/api/classes");
      if (res.ok) {
        const data = await res.json();
        setClasses(data.classes || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [page, statusFilter]);

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchStudents();
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, role: "STUDENT" }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Student created successfully!");
        setShowAddModal(false);
        setFormData({
          name: "",
          email: "",
          password: "",
          phone: "",
          studentId: "",
          gradeLevel: "Sophomore (Year 2)",
          classId: "",
        });
        fetchStudents();
      } else {
        showToast(data.error || "Failed to create student", "error");
      }
    } catch {
      showToast("Error creating student", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!toggleStudent) return;
    try {
      const res = await fetch(`/api/users/${toggleStudent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !toggleStudent.isActive }),
      });
      if (res.ok) {
        showToast(`Student ${!toggleStudent.isActive ? "activated" : "deactivated"} successfully!`);
        setToggleStudent(null);
        fetchStudents();
      } else {
        showToast("Failed to update status", "error");
      }
    } catch {
      showToast("Network error", "error");
    }
  };

  return (
    <DashboardLayout allowedRoles={["ADMIN"]}>
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Student Directory</h1>
            <p className="text-xs text-slate-500 mt-1">
              Enroll, monitor, activate, and manage academic cohorts.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Add New Student
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 flex flex-col md:flex-row gap-3 items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="flex-1 w-full md:max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, ID, or email..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15 text-slate-800"
            />
          </form>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Filter className="w-3.5 h-3.5" />
              <span>Status:</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            >
              <option value="all">All Students</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <button
              onClick={() => fetchStudents()}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Table of Students */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Student ID</th>
                  <th className="py-3.5 px-4">Enrolled Class</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Registered</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-6 h-6 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Loading student records...</span>
                      </div>
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No student records found matching criteria.
                    </td>
                  </tr>
                ) : (
                  students.map((student) => {
                    const primaryClass = student.enrollments?.[0]?.class?.name || "Not Enrolled";
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                student.avatarUrl ||
                                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                                  student.name
                                )}`
                              }
                              alt={student.name}
                              className="w-8 h-8 rounded-full border border-slate-200 object-cover"
                            />
                            <div>
                              <p className="font-bold text-slate-900">{student.name}</p>
                              <p className="text-[11px] text-slate-400">{student.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                          {student.studentProfile?.studentId || "N/A"}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {primaryClass}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={student.isActive ? "success" : "danger"} size="sm">
                            {student.isActive ? "Active" : "Deactivated"}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-slate-400">
                          {formatDate(student.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedStudent(student);
                                setShowDetailModal(true);
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                              title="View Profile"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setToggleStudent(student)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                student.isActive
                                  ? "text-rose-500 hover:bg-rose-50"
                                  : "text-emerald-500 hover:bg-emerald-50"
                              }`}
                              title={student.isActive ? "Deactivate Account" : "Activate Account"}
                            >
                              {student.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-50 hover:bg-slate-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-50 hover:bg-slate-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Create Student Modal */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Enroll New Student"
          description="Create a student account and assign initial academic class."
        >
          <form onSubmit={handleCreateStudent} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. John Doe"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="student@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Initial Password *</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Student ID (Optional)</label>
                <input
                  type="text"
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  placeholder="STU-2024-XXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Grade Level</label>
                <input
                  type="text"
                  value={formData.gradeLevel}
                  onChange={(e) => setFormData({ ...formData, gradeLevel: e.target.value })}
                  placeholder="Year 2 / Sophomore"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Assign Class / Batch</label>
              <select
                value={formData.classId}
                onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              >
                <option value="">Select a class (optional)...</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.course?.title})
                  </option>
                ))}
              </select>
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
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? "Enrolling..." : "Create Student Account"}
              </button>
            </div>
          </form>
        </Modal>

        {/* View Student Profile Modal */}
        {selectedStudent && (
          <Modal
            isOpen={showDetailModal}
            onClose={() => setShowDetailModal(false)}
            title="Student Profile Overview"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                <img
                  src={
                    selectedStudent.avatarUrl ||
                    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                      selectedStudent.name
                    )}`
                  }
                  alt={selectedStudent.name}
                  className="w-14 h-14 rounded-full border border-slate-200 object-cover"
                />
                <div>
                  <h4 className="text-base font-semibold tracking-[-0.02em] text-slate-900">{selectedStudent.name}</h4>
                  <p className="text-xs text-slate-500">{selectedStudent.email}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="blue" size="sm">
                      {selectedStudent.studentProfile?.studentId || "ID: N/A"}
                    </Badge>
                    <Badge variant={selectedStudent.isActive ? "success" : "danger"} size="sm">
                      {selectedStudent.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Grade Level:</span>
                  <span className="font-bold text-slate-800">
                    {selectedStudent.studentProfile?.gradeLevel || "Not specified"}
                  </span>
                </div>
                <div className="p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Enrollment Date:</span>
                  <span className="font-bold text-slate-800">
                    {formatDate(selectedStudent.createdAt)}
                  </span>
                </div>
              </div>

              <div>
                <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Enrolled Classes & Batches
                </h5>
                <div className="space-y-2">
                  {selectedStudent.enrollments?.length === 0 ? (
                    <p className="text-xs text-slate-400">Not enrolled in any class yet.</p>
                  ) : (
                    selectedStudent.enrollments?.map((enr: any) => (
                      <div
                        key={enr.class.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                      >
                        <span className="font-bold text-slate-800">{enr.class.name}</span>
                        <span className="text-slate-500">{enr.class.course?.title}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </Modal>
        )}

        {/* Toggle Active/Inactive Confirm Dialog */}
        <ConfirmDialog
          isOpen={!!toggleStudent}
          onClose={() => setToggleStudent(null)}
          onConfirm={handleToggleStatus}
          title={toggleStudent?.isActive ? "Deactivate Student?" : "Activate Student?"}
          message={`Are you sure you want to ${
            toggleStudent?.isActive ? "deactivate" : "reactivate"
          } ${toggleStudent?.name}'s account? Academic records and grades will be preserved.`}
          confirmText={toggleStudent?.isActive ? "Deactivate" : "Activate"}
          isDestructive={toggleStudent?.isActive}
        />
      </div>
    </DashboardLayout>
  );
}
