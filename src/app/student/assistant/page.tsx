"use client";

import React, { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AIAssistantModal } from "@/components/ai/AIAssistantModal";
import {
  Sparkles,
  Cpu,
  Database,
  Lock,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
} from "lucide-react";

export default function AssistantPage() {
  const [modalOpen, setModalOpen] = useState(true);

  return (
    <DashboardLayout allowedRoles={["STUDENT", "TEACHER", "ADMIN"]}>
      <div className="max-w-4xl mx-auto space-y-8 py-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200">
                AI Dual Pipeline
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1">
                <Lock className="w-3 h-3" /> Private On-Premise RAG
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              LMS Academic AI Assistant
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Course document retrieval powered locally by Phi 3.5 & nomic-embed-text.
            </p>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Launch Assistant
          </button>
        </div>

        {/* Pipeline Architecture Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Local RAG Pipeline Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Cpu className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-100/70 text-indigo-700">
                ACTIVE
              </span>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Pipeline 1: Local RAG</h3>
              <p className="text-xs text-slate-500 mt-1">
                Dedicated for conceptual learning, syllabus questions, and course-document Q&A.
              </p>
            </div>
            <ul className="text-xs text-slate-600 space-y-2">
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                <span><strong>LLM:</strong> Local Microsoft Phi 3.5</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                <span><strong>Embeddings:</strong> nomic-embed-text (Local)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                <span><strong>Data Privacy:</strong> Zero cloud upload of institutional notes</span>
              </li>
            </ul>
          </div>

          {/* NL2SQL Pipeline Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center font-bold">
                <Database className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-cyan-100/70 text-cyan-700">
                SEPARATE
              </span>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Pipeline 2: NL2SQL</h3>
              <p className="text-xs text-slate-500 mt-1">
                Dedicated for structured database inquiries (grades, enrolled counts, marks).
              </p>
            </div>
            <ul className="text-xs text-slate-600 space-y-2">
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0" />
                <span><strong>Model:</strong> Cloud LLM with schema-only access</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0" />
                <span><strong>Security:</strong> Read-only SQL validation rules</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-cyan-500 shrink-0" />
                <span><strong>Isolation:</strong> Documents are never transmitted to cloud</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Assistant Dialog Trigger */}
        <AIAssistantModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
        />
      </div>
    </DashboardLayout>
  );
}
