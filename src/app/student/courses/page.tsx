"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/context/ToastContext";
import { BookOpen, FolderKanban, Users, Layers, Award } from "lucide-react";
import Link from "next/link";

export default function StudentCoursesPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    fetch("/api/classes")
      .then((res) => res.json())
      .then((data) => setClasses(data.classes || []))
      .catch(() => showToast("Failed to fetch enrolled classes", "error"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">My Courses & Academic Batches</h1>
          <p className="text-xs text-slate-500 mt-1">
            Official degree programs and class cohorts you are currently actively enrolled in.
          </p>
        </div>

        <div className="space-y-6">
          {loading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))
          ) : classes.length === 0 ? (
            <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              You are not currently enrolled in any classes. Please contact the administrator.
            </div>
          ) : (
            classes.map((cls) => (
              <div
                key={cls.id}
                className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[11px] font-bold text-slate-900 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200/80">
                      {cls.course?.title} ({cls.course?.code})
                    </span>
                    <h2 className="text-lg font-semibold tracking-[-0.02em] text-slate-900 mt-1">{cls.name}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" size="sm">Academic Year: {cls.academicYear}</Badge>
                    <Badge variant="success" size="sm">Enrolled & Active</Badge>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                    Enrolled Subjects in this Class:
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {cls.subjects?.map((sub: any) => (
                      <div
                        key={sub.id}
                        className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors flex flex-col justify-between"
                      >
                        <div>
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-teal-700 border border-teal-200 w-fit block mb-1">
                            {sub.code}
                          </span>
                          <h5 className="font-bold text-xs text-slate-900">{sub.name}</h5>
                          <p className="text-[11px] text-slate-500 mt-1">
                            Instructor: {sub.teacher?.name || "Faculty Assigned"}
                          </p>
                        </div>

                        <div className="mt-4 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">
                            {sub._count?.materials || 0} Materials
                          </span>
                          <Link
                            href="/student/materials"
                            className="font-bold text-slate-900 hover:text-slate-950"
                          >
                            Open Notes
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
