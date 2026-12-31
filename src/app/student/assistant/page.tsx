"use client";

import React, { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AIAssistantModal } from "@/components/ai/AIAssistantModal";
import {
  Sparkles,
  Cpu,
  Database,
  Lock,
  CheckCircle2,
} from "lucide-react";

export default function AssistantPage() {
  const [modalOpen, setModalOpen] = useState(true);

  return (
    <DashboardLayout allowedRoles={["STUDENT", "TEACHER", "ADMIN"]}>
      <div className="max-w-4xl mx-auto space-y-8 py-2">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200/70">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full border border-slate-200 bg-white text-slate-600 text-[11px] font-medium">
                Dual pipeline
              </span>
              <span className="px-2.5 py-0.5 rounded-full border border-emerald-200/70 bg-emerald-50/70 text-emerald-700 text-[11px] font-medium flex items-center gap-1">
                <Lock className="w-3 h-3" /> Private RAG
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-950 tracking-[-0.03em]">
              Academic AI Assistant
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Course document retrieval powered locally by Phi 3.5 & nomic-embed-text.
            </p>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-full bg-slate-950 hover:bg-slate-800 text-white font-medium text-xs flex items-center gap-2 transition-colors shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Open assistant
          </button>
        </div>

        {/* Architecture Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 rounded-2xl border border-slate-200/80 bg-white">
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center">
                <Cpu className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border border-emerald-200/70 bg-emerald-50 text-emerald-700">
                Active
              </span>
            </div>
            <div>
              <h3 className="font-semibold text-slate-950 text-base tracking-tight">
                Local RAG
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Conceptual learning, syllabus questions, and course-document Q&A.
              </p>
            </div>
            <ul className="text-xs text-slate-600 space-y-2 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Local Microsoft Phi 3.5</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>nomic-embed-text embeddings</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Zero cloud upload of institutional notes</span>
              </li>
            </ul>
          </div>

          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center">
                <Database className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-slate-600">
                Separate
              </span>
            </div>
            <div>
              <h3 className="font-semibold text-slate-950 text-base tracking-tight">
                NL2SQL
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Structured database inquiries such as grades, enrollments, and marks.
              </p>
            </div>
            <ul className="text-xs text-slate-600 space-y-2 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Schema-only cloud access</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Read-only SQL validation rules</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Documents remain isolated on premise</span>
              </li>
            </ul>
          </div>
        </div>

        <AIAssistantModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      </div>
    </DashboardLayout>
  );
}
