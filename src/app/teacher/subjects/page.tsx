"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/context/ToastContext";
import { FolderKanban, FileText, FileCheck, Layers, BookOpen } from "lucide-react";
import Link from "next/link";

export default function TeacherSubjectsPage() {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    fetch("/api/subjects")
      .then((res) => res.json())
      .then((data) => setSubjects(data.subjects || []))
      .catch(() => showToast("Failed to fetch subjects", "error"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Assigned Subjects</h1>
          <p className="text-xs text-slate-500 mt-1">
            Course modules and curriculum subjects assigned to your teaching workload.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))
          ) : subjects.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              No subjects currently assigned to your profile.
            </div>
          ) : (
            subjects.map((sub) => (
              <div
                key={sub.id}
                className="p-6 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-teal-700 border border-teal-200">
                      {sub.code}
                    </span>
                    <Badge variant="blue" size="sm">{sub.class?.name}</Badge>
                  </div>

                  <h3 className="font-semibold tracking-[-0.02em] text-base text-slate-900 mb-1">{sub.name}</h3>
                  <p className="text-xs text-slate-500 mb-4 line-clamp-2">
                    {sub.description || "Course curriculum module"}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-semibold">
                    <span className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-blue-500" />
                      {sub._count?.materials || 0} Materials
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <FileCheck className="w-3.5 h-3.5 text-slate-500" />
                      {sub._count?.assignments || 0} Assignments
                    </span>
                  </div>

                  <Link
                    href={`/teacher/materials?subjectId=${sub.id}`}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-200 text-slate-900 text-xs font-bold transition-colors"
                  >
                    Materials
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
