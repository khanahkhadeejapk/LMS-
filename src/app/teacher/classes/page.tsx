"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/context/ToastContext";
import { Layers, Users, FolderKanban, Eye } from "lucide-react";

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState<any>(null);

  const { showToast } = useToast();

  useEffect(() => {
    fetch("/api/classes")
      .then((res) => res.json())
      .then((data) => setClasses(data.classes || []))
      .catch(() => showToast("Failed to fetch assigned classes", "error"))
      .finally(() => setLoading(false));
  }, []);

  const openClassDetails = async (cls: any) => {
    try {
      const res = await fetch(`/api/classes/${cls.id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedClass(data.class);
      }
    } catch {
      showToast("Error loading roster", "error");
    }
  };

  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">My Assigned Classes</h1>
          <p className="text-xs text-slate-500 mt-1">
            Classes and student cohorts assigned to your teaching schedule.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))
          ) : classes.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              No classes currently assigned. Contact your academic administrator.
            </div>
          ) : (
            classes.map((cls) => (
              <div
                key={cls.id}
                className="p-6 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold text-slate-900 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200/80">
                      {cls.course?.title}
                    </span>
                    <Badge variant="outline" size="sm">{cls.academicYear}</Badge>
                  </div>

                  <h3 className="font-semibold tracking-[-0.02em] text-base text-slate-900 mb-1">{cls.name}</h3>
                  <p className="text-xs text-slate-500 mb-4 line-clamp-2">
                    {cls.description || "Class cohort"}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-blue-500" />
                      {cls._count?.enrollments || 0} Students
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <FolderKanban className="w-3.5 h-3.5 text-purple-500" />
                      {cls.subjects?.length || 0} Subjects
                    </span>
                  </div>

                  <button
                    onClick={() => openClassDetails(cls)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
                  >
                    View Roster
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Class Details Modal */}
        {selectedClass && (
          <Modal
            isOpen={!!selectedClass}
            onClose={() => setSelectedClass(null)}
            title={`Class Roster: ${selectedClass.name}`}
            description={`${selectedClass.course?.title} • ${selectedClass.academicYear}`}
            maxWidth="xl"
          >
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Enrolled Students ({selectedClass.enrollments?.length || 0})
              </h4>

              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
                {selectedClass.enrollments?.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-400">No students enrolled yet.</p>
                ) : (
                  selectedClass.enrollments?.map((enr: any) => (
                    <div key={enr.student.id} className="p-3 flex items-center justify-between">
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
                          <p className="text-[11px] text-slate-400">{enr.student.email}</p>
                        </div>
                      </div>

                      <Badge variant="blue" size="sm">
                        {enr.student.studentProfile?.studentId || "Student"}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Modal>
        )}
      </div>
    </DashboardLayout>
  );
}
