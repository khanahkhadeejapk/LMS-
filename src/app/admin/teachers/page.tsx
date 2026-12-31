"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import {
  Users,
  Search,
  Plus,
  UserCheck,
  UserX,
  Eye,
  Filter,
  RefreshCw,
  BookOpen,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
  const [toggleTeacher, setToggleTeacher] = useState<any>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    qualification: "",
    bio: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        role: "TEACHER",
        page: page.toString(),
        limit: "15",
      });
      if (search) params.append("search", search);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const res = await fetch(`/api/users?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTeachers(data.users || []);
        setTotalPages(data.pagination?.pages || 1);
      }
    } catch {
      showToast("Failed to load teachers", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchTeachers();
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, role: "TEACHER" }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Teacher created successfully!");
        setShowAddModal(false);
        setFormData({
          name: "",
          email: "",
          password: "",
          phone: "",
          qualification: "",
          bio: "",
        });
        fetchTeachers();
      } else {
        showToast(data.error || "Failed to create teacher", "error");
      }
    } catch {
      showToast("Error creating teacher", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!toggleTeacher) return;
    try {
      const res = await fetch(`/api/users/${toggleTeacher.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !toggleTeacher.isActive }),
      });
      if (res.ok) {
        showToast(`Teacher ${!toggleTeacher.isActive ? "activated" : "deactivated"} successfully!`);
        setToggleTeacher(null);
        fetchTeachers();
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
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Faculty Directory</h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage instructors, assigned classes, subjects, and teaching credentials.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Add New Teacher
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
              placeholder="Search by instructor name, qualification, or email..."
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
              <option value="all">All Faculty</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <button
              onClick={() => fetchTeachers()}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Table of Teachers */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Instructor</th>
                  <th className="py-3.5 px-4">Qualification</th>
                  <th className="py-3.5 px-4">Assigned Subjects</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-6 h-6 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                        <span>Loading teacher records...</span>
                      </div>
                    </td>
                  </tr>
                ) : teachers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No instructors found matching criteria.
                    </td>
                  </tr>
                ) : (
                  teachers.map((teacher) => {
                    const assignedSubjects = teacher.teacherAssignments?.map((ta: any) => ta.subject?.name).filter(Boolean) || [];
                    return (
                      <tr key={teacher.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                teacher.avatarUrl ||
                                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                                  teacher.name
                                )}`
                              }
                              alt={teacher.name}
                              className="w-8 h-8 rounded-full border border-slate-200 object-cover"
                            />
                            <div>
                              <p className="font-bold text-slate-900">{teacher.name}</p>
                              <p className="text-[11px] text-slate-400">{teacher.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                          {teacher.teacherProfile?.qualification || "Not specified"}
                        </td>
                        <td className="py-3.5 px-4">
                          {assignedSubjects.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {assignedSubjects.slice(0, 2).map((s: string, idx: number) => (
                                <Badge key={idx} variant="blue" size="sm">
                                  {s}
                                </Badge>
                              ))}
                              {assignedSubjects.length > 2 && (
                                <Badge variant="outline" size="sm">
                                  +{assignedSubjects.length - 2}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">No subjects assigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant={teacher.isActive ? "success" : "danger"} size="sm">
                            {teacher.isActive ? "Active" : "Deactivated"}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-slate-400">
                          {formatDate(teacher.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedTeacher(teacher);
                                setShowDetailModal(true);
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                              title="View Profile"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setToggleTeacher(teacher)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                teacher.isActive
                                  ? "text-rose-500 hover:bg-rose-50"
                                  : "text-emerald-500 hover:bg-emerald-50"
                              }`}
                              title={teacher.isActive ? "Deactivate Account" : "Activate Account"}
                            >
                              {teacher.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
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

        {/* Create Teacher Modal */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Add Faculty Member"
          description="Register a new teacher account with credentials and qualification info."
        >
          <form onSubmit={handleCreateTeacher} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Dr. Marcus Vance"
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
                  placeholder="teacher@example.com"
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Academic Degree / Qualification</label>
                <input
                  type="text"
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  placeholder="e.g. Ph.D. in Physics, MIT"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Instructor Bio & Focus</label>
              <textarea
                rows={2}
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                placeholder="Background, teaching interests, and office hours..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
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
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? "Adding..." : "Add Instructor"}
              </button>
            </div>
          </form>
        </Modal>

        {/* View Teacher Details Modal */}
        {selectedTeacher && (
          <Modal
            isOpen={showDetailModal}
            onClose={() => setShowDetailModal(false)}
            title="Faculty Member Profile"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                <img
                  src={
                    selectedTeacher.avatarUrl ||
                    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                      selectedTeacher.name
                    )}`
                  }
                  alt={selectedTeacher.name}
                  className="w-14 h-14 rounded-full border border-slate-200 object-cover"
                />
                <div>
                  <h4 className="text-base font-semibold tracking-[-0.02em] text-slate-900">{selectedTeacher.name}</h4>
                  <p className="text-xs text-slate-500">{selectedTeacher.email}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="purple" size="sm">FACULTY</Badge>
                    <Badge variant={selectedTeacher.isActive ? "success" : "danger"} size="sm">
                      {selectedTeacher.isActive ? "Active" : "Deactivated"}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-100 text-xs">
                <span className="text-slate-400 block mb-1">Qualification:</span>
                <span className="font-bold text-slate-800">
                  {selectedTeacher.teacherProfile?.qualification || "None specified"}
                </span>
                {selectedTeacher.teacherProfile?.bio && (
                  <p className="mt-2 text-slate-600 text-[11px] leading-relaxed">
                    {selectedTeacher.teacherProfile?.bio}
                  </p>
                )}
              </div>

              <div>
                <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Assigned Classes & Subjects
                </h5>
                <div className="space-y-2">
                  {selectedTeacher.teacherAssignments?.length === 0 ? (
                    <p className="text-xs text-slate-400">No classes assigned yet.</p>
                  ) : (
                    selectedTeacher.teacherAssignments?.map((ta: any) => (
                      <div
                        key={ta.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                      >
                        <span className="font-bold text-slate-800">{ta.subject?.name || "All Subjects"}</span>
                        <span className="text-slate-500">{ta.class.name}</span>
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
          isOpen={!!toggleTeacher}
          onClose={() => setToggleTeacher(null)}
          onConfirm={handleToggleStatus}
          title={toggleTeacher?.isActive ? "Deactivate Instructor?" : "Activate Instructor?"}
          message={`Are you sure you want to ${
            toggleTeacher?.isActive ? "deactivate" : "reactivate"
          } ${toggleTeacher?.name}'s account? All existing courses, subjects, and materials will remain safe.`}
          confirmText={toggleTeacher?.isActive ? "Deactivate" : "Activate"}
          isDestructive={toggleTeacher?.isActive}
        />
      </div>
    </DashboardLayout>
  );
}
