"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/context/ToastContext";
import {
  FileText,
  Search,
  Filter,
  Download,
  Eye,
  BookOpen,
  FolderKanban,
  Sparkles,
} from "lucide-react";
import { formatDate, formatFileSize, getFileIconColor } from "@/lib/utils";
import { MaterialSummarizerModal } from "@/components/ai/MaterialSummarizerModal";

export default function StudentMaterialsPage() {
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("all");
  const [summarizingMaterial, setSummarizingMaterial] = useState<any>(null);

  const { showToast } = useToast();

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (fileTypeFilter !== "all") params.append("fileType", fileTypeFilter);

      const res = await fetch(`/api/materials?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMaterials(data.materials || []);
      }
    } catch {
      showToast("Failed to fetch learning materials", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [fileTypeFilter]);

  return (
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-lilac-950 tracking-tight">Study Notes & Resources</h1>
          <p className="text-xs text-lilac-900/80 mt-1">
            Searchable repository of lecture slides, lab manuals, and revision documents.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="p-4 rounded-3xl glass-panel flex flex-col md:flex-row gap-3 items-center justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchMaterials();
            }}
            className="flex-1 w-full md:max-w-md relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by topic, chapter, or keyword..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-lilac-50 border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
            />
          </form>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Filter className="w-3.5 h-3.5" />
              <span>Format:</span>
            </div>
            <select
              value={fileTypeFilter}
              onChange={(e) => setFileTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-lilac-50 border border-lilac-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
            >
              <option value="all">All File Formats</option>
              <option value="pdf">PDF Documents</option>
              <option value="docx">Word Documents</option>
              <option value="pptx">PowerPoint</option>
              <option value="video">Videos</option>
            </select>
          </div>
        </div>

        {/* Materials Grid / Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))
          ) : materials.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-400 bg-white rounded-2xl border border-lilac-200">
              No learning materials matching your search.
            </div>
          ) : (
            materials.map((mat) => (
              <div
                key={mat.id}
                className="p-6 rounded-3xl glass-panel hover:border-lilac-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold text-teal-700 bg-lilac-100 px-2.5 py-0.5 rounded-lg border border-teal-200">
                      {mat.subject?.code}
                    </span>
                    <Badge variant="outline" size="sm">
                      {mat.fileType?.toUpperCase()} • {formatFileSize(mat.fileSize)}
                    </Badge>
                  </div>

                  <div className="flex items-start gap-3 mb-2">
                    <div className={`p-2 rounded-xl shrink-0 ${getFileIconColor(mat.fileType)}`}>
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold tracking-[-0.02em] text-sm text-slate-900 leading-snug line-clamp-2">
                        {mat.title}
                      </h3>
                      {mat.topic && (
                        <p className="text-[11px] text-slate-900 font-semibold mt-0.5">
                          {mat.topic.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {mat.description && (
                    <p className="text-xs text-slate-500 line-clamp-2 mt-2 leading-relaxed">
                      {mat.description}
                    </p>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-lilac-100 flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="truncate">By {mat.uploadedBy?.name || "Teacher"}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSummarizingMaterial(mat)}
                      className="px-2.5 py-1.5 rounded-xl glass-pill text-lilac-950 font-semibold flex items-center gap-1"
                      title="AI Summary, Flashcards, Definitions & Formulas"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-lilac-700" /> Summarize
                    </button>
                    <a
                      href={mat.fileUrl}
                      download={mat.fileName}
                      className="px-3 py-1.5 rounded-xl glass-pill-lilac liquid-shine text-lilac-950 font-bold transition-all flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <MaterialSummarizerModal
          material={summarizingMaterial}
          onClose={() => setSummarizingMaterial(null)}
        />
      </div>
    </DashboardLayout>
  );
}
