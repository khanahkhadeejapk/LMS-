"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/context/ToastContext";
import { FolderKanban, FileText, FileCheck, User } from "lucide-react";
import Link from "next/link";

export default function StudentSubjectsPage() {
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
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Enrolled Subjects & Modules</h1>
          <p className="text-xs text-slate-500 mt-1">
            Access curriculum topics, lecture materials, and problem sets for your academic subjects.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))
          ) : subjects.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              No subjects currently enrolled.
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
                    {sub.description || "Course subject module"}
                  </p>

                  {sub.teacher && (
                    <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-100 mb-4">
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
                      <div className="text-[11px]">
                        <span className="text-slate-400 block text-[9px] uppercase font-bold">Instructor</span>
                        <span className="font-bold text-slate-800">{sub.teacher.name}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-slate-500 font-semibold">
                    <span className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-blue-500" />
                      {sub._count?.materials || 0} Notes
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <FileCheck className="w-3.5 h-3.5 text-slate-500" />
                      {sub._count?.assignments || 0} Tasks
                    </span>
                  </div>

                  <Link
                    href="/student/materials"
                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-200 text-slate-900 text-xs font-bold transition-colors"
                  >
                    View Notes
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
