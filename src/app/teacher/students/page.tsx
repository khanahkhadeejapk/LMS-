"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/context/ToastContext";
import {
  GraduationCap,
  Search,
  Eye,
  BookOpen,
  Award,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  const { showToast } = useToast();

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ role: "STUDENT" });
      if (search) params.append("search", search);

      const res = await fetch(`/api/users?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setStudents(data.users || []);
      }
    } catch {
      showToast("Failed to fetch students", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">My Students</h1>
          <p className="text-xs text-slate-500 mt-1">
            Students enrolled in your assigned classes and academic subject sections.
          </p>
        </div>

        {/* Search */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchStudents();
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, ID, or email..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
          </form>
        </div>

        {/* Students Table */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Student ID</th>
                  <th className="py-3.5 px-4">Class Batch</th>
                  <th className="py-3.5 px-4">Enrolled Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      Loading students in your classes...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No students found in your assigned classes.
                    </td>
                  </tr>
                ) : (
                  students.map((student) => (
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
                      <td className="py-3.5 px-4 text-slate-700">
                        {student.enrollments?.[0]?.class?.name || "Enrolled"}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {formatDate(student.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedStudent(student)}
                          className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-200 text-slate-900 text-xs font-bold transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Profile
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Student Detail Modal */}
        {selectedStudent && (
          <Modal
            isOpen={!!selectedStudent}
            onClose={() => setSelectedStudent(null)}
            title="Student Profile"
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
                  <p className="text-xs font-mono font-semibold text-slate-900 mt-1">
                    ID: {selectedStudent.studentProfile?.studentId || "N/A"}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-100 text-xs space-y-1">
                <p className="text-slate-500">
                  Grade Level: <span className="font-bold text-slate-800">{selectedStudent.studentProfile?.gradeLevel || "Standard"}</span>
                </p>
                <p className="text-slate-500">
                  Contact: <span className="font-bold text-slate-800">{selectedStudent.phone || "Not provided"}</span>
                </p>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </DashboardLayout>
  );
}
