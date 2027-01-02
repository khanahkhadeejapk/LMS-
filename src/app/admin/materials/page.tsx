"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import {
  FileText,
  Search,
  Filter,
  Download,
  Trash2,
  ExternalLink,
  BookOpen,
  Sparkles,
} from "lucide-react";
import { formatDate, formatFileSize, getFileIconColor } from "@/lib/utils";
import { MaterialSummarizerModal } from "@/components/ai/MaterialSummarizerModal";

export default function AdminMaterialsPage() {
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("all");
  const [deletingMaterial, setDeletingMaterial] = useState<any>(null);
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
      showToast("Failed to fetch materials", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [fileTypeFilter]);

  const handleDelete = async () => {
    if (!deletingMaterial) return;
    try {
      const res = await fetch(`/api/materials/${deletingMaterial.id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Material deleted successfully");
        setDeletingMaterial(null);
        fetchMaterials();
      } else {
        showToast("Failed to delete material", "error");
      }
    } catch {
      showToast("Network error", "error");
    }
  };

  return (
    <DashboardLayout allowedRoles={["ADMIN"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-lilac-950 tracking-tight">Learning Materials Repository</h1>
          <p className="text-xs text-lilac-900/80 mt-1">
            Global repository of lecture notes, slides, lab manuals, and educational resources.
          </p>
        </div>

        {/* Filter & Search Bar */}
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
              placeholder="Search materials by title, subject, or topic..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-lilac-50 border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
            />
          </form>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Filter className="w-3.5 h-3.5" />
              <span>Type:</span>
            </div>
            <select
              value={fileTypeFilter}
              onChange={(e) => setFileTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-lilac-50 border border-lilac-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
            >
              <option value="all">All Formats</option>
              <option value="pdf">PDF Documents</option>
              <option value="docx">Word Documents</option>
              <option value="pptx">PowerPoint</option>
              <option value="video">Videos</option>
            </select>
          </div>
        </div>

        {/* Materials Table */}
        <div className="bg-white border border-lilac-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-lilac-50/80 border-b border-lilac-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Document Title</th>
                  <th className="py-3.5 px-4">Subject & Class</th>
                  <th className="py-3.5 px-4">Format & Size</th>
                  <th className="py-3.5 px-4">Uploaded By</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lilac-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Loading materials...
                    </td>
                  </tr>
                ) : materials.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No learning materials found.
                    </td>
                  </tr>
                ) : (
                  materials.map((mat) => (
                    <tr key={mat.id} className="hover:bg-lilac-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`p-2 rounded-lg font-bold text-xs uppercase ${getFileIconColor(mat.fileType)}`}>
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{mat.title}</p>
                            {mat.topic && (
                              <p className="text-[11px] text-slate-900 font-medium">{mat.topic.name}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{mat.subject?.name}</p>
                        <p className="text-[11px] text-slate-400">{mat.subject?.class?.name}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="outline" size="sm">
                          {mat.fileType?.toUpperCase()} • {formatFileSize(mat.fileSize)}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {mat.uploadedBy?.name || "Instructor"}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {formatDate(mat.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSummarizingMaterial(mat)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full glass-pill text-[11px] font-medium text-lilac-950"
                            title="AI Study Pack: Revision Bullets, Flashcards, Definitions & Formulas"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-lilac-700" />
                            <span>Summarize</span>
                          </button>
                          <a
                            href={mat.fileUrl}
                            download={mat.fileName}
                            className="p-1.5 text-slate-400 hover:text-lilac-950 rounded-lg transition-colors"
                            title="Download Material"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => setDeletingMaterial(mat)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                            title="Delete Material"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <MaterialSummarizerModal
          material={summarizingMaterial}
          onClose={() => setSummarizingMaterial(null)}
        />

        {/* Delete Confirm */}
        <ConfirmDialog
          isOpen={!!deletingMaterial}
          onClose={() => setDeletingMaterial(null)}
          onConfirm={handleDelete}
          title="Delete Learning Material?"
          message={`Are you sure you want to delete '${deletingMaterial?.title}'? Students will no longer be able to download this file.`}
          confirmText="Delete"
          isDestructive={true}
        />
      </div>
    </DashboardLayout>
  );
}
