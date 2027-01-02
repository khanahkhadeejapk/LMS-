"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import {
  FileText,
  Plus,
  Search,
  Upload,
  Download,
  Trash2,
  FolderPlus,
  Eye,
  CheckCircle,
  Sparkles,
} from "lucide-react";
import { formatDate, formatFileSize, getFileIconColor } from "@/lib/utils";
import { MaterialSummarizerModal } from "@/components/ai/MaterialSummarizerModal";

export default function TeacherMaterialsPage() {
  const [materials, setMaterials] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showTopicModal, setShowTopicModal] = useState(false);
  const [deletingMaterial, setDeletingMaterial] = useState<any>(null);
  const [summarizingMaterial, setSummarizingMaterial] = useState<any>(null);

  // Upload Form State
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    subjectId: "",
    topicId: "",
    visibility: "ENROLLED_ONLY",
  });

  // Topic Form State
  const [topicName, setTopicName] = useState("");
  const [topicSubjectId, setTopicSubjectId] = useState("");

  const { showToast } = useToast();

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);

      const res = await fetch(`/api/materials?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMaterials(data.materials || []);
      }
    } catch {
      showToast("Failed to load materials", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await fetch("/api/subjects");
      if (res.ok) {
        const data = await res.json();
        const subs = data.subjects || [];
        setSubjects(subs);
        if (subs.length > 0 && !formData.subjectId) {
          setFormData((prev) => ({ ...prev, subjectId: subs[0].id }));
          setTopicSubjectId(subs[0].id);
          fetchTopics(subs[0].id);
        }
      }
    } catch {
      // ignore
    }
  };

  const fetchTopics = async (subjId: string) => {
    try {
      const res = await fetch(`/api/topics?subjectId=${subjId}`);
      if (res.ok) {
        const data = await res.json();
        setTopics(data.topics || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchMaterials();
    fetchSubjects();
  }, []);

  const handleSubjectChange = (subjId: string) => {
    setFormData((prev) => ({ ...prev, subjectId: subjId, topicId: "" }));
    fetchTopics(subjId);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      showToast("Please choose a file to upload", "error");
      return;
    }

    setUploading(true);
    try {
      // Step 1: Upload file binary to /api/materials/upload
      const fileData = new FormData();
      fileData.append("file", uploadFile);

      const uploadRes = await fetch("/api/materials/upload", {
        method: "POST",
        body: fileData,
      });

      const uploaded = await uploadRes.json();
      if (!uploadRes.ok) {
        showToast(uploaded.error || "Failed to upload file", "error");
        setUploading(false);
        return;
      }

      // Step 2: Create material database record
      const materialRes = await fetch("/api/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          subjectId: formData.subjectId,
          topicId: formData.topicId || null,
          visibility: formData.visibility,
          fileUrl: uploaded.fileUrl,
          fileName: uploaded.fileName,
          fileType: uploaded.fileType,
          fileSize: uploaded.fileSize,
        }),
      });

      if (materialRes.ok) {
        showToast("Material uploaded and broadcasted to enrolled students!");
        setShowUploadModal(false);
        setUploadFile(null);
        setFormData({
          title: "",
          description: "",
          subjectId: subjects[0]?.id || "",
          topicId: "",
          visibility: "ENROLLED_ONLY",
        });
        fetchMaterials();
      } else {
        const matErr = await materialRes.json();
        showToast(matErr.error || "Failed to save material record", "error");
      }
    } catch {
      showToast("Error processing upload", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicName || !topicSubjectId) return;

    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: topicName, subjectId: topicSubjectId }),
      });
      if (res.ok) {
        showToast("Topic module added!");
        setShowTopicModal(false);
        setTopicName("");
        if (formData.subjectId === topicSubjectId) {
          fetchTopics(topicSubjectId);
        }
      }
    } catch {
      showToast("Failed to create topic", "error");
    }
  };

  const handleDelete = async () => {
    if (!deletingMaterial) return;
    try {
      const res = await fetch(`/api/materials/${deletingMaterial.id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Material deleted");
        setDeletingMaterial(null);
        fetchMaterials();
      }
    } catch {
      showToast("Failed to delete material", "error");
    }
  };

  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-lilac-950 tracking-tight">Teaching Materials</h1>
            <p className="text-xs text-lilac-900/80 mt-1">
              Upload lecture slides, problem sets, lab guides, and organize by subject topic.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowTopicModal(true)}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-lilac-200 hover:bg-lilac-50 text-slate-700 text-xs font-semibold transition-all flex items-center gap-1.5"
            >
              <FolderPlus className="w-4 h-4 text-slate-900" /> Add Topic Module
            </button>
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-4 py-2.5 rounded-xl glass-pill-lilac liquid-shine text-lilac-950 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" /> Upload Material
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-4 rounded-3xl glass-panel">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchMaterials();
            }}
            className="relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search materials by title or topic..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-lilac-50 border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
            />
          </form>
        </div>

        {/* Materials Table */}
        <div className="bg-white border border-lilac-200/80 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-lilac-50/80 border-b border-lilac-200/80 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3.5 px-4">Title & Topic</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Type & Size</th>
                  <th className="py-3.5 px-4">Uploaded</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lilac-100 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      Loading materials...
                    </td>
                  </tr>
                ) : materials.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No materials found. Click "Upload Material" to add documents.
                    </td>
                  </tr>
                ) : (
                  materials.map((mat) => (
                    <tr key={mat.id} className="hover:bg-lilac-50/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${getFileIconColor(mat.fileType)}`}>
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{mat.title}</p>
                            {mat.topic && (
                              <p className="text-[11px] text-slate-900 font-semibold">{mat.topic.name}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {mat.subject?.name}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="outline" size="sm">
                          {mat.fileType?.toUpperCase()} • {formatFileSize(mat.fileSize)}
                        </Badge>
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
                            title="Download"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => setDeletingMaterial(mat)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                            title="Delete"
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

        {/* Upload Modal */}
        <MaterialSummarizerModal
          material={summarizingMaterial}
          onClose={() => setSummarizingMaterial(null)}
        />

        <Modal
          isOpen={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          title="Upload Learning Material"
          description="Upload educational notes, slides, manuals, or worksheets for your students."
        >
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Document Title *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Chapter 4: AVL Trees Lecture Slides"
                className="w-full px-3 py-2 rounded-xl border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject *</label>
                <select
                  required
                  value={formData.subjectId}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Topic Module</label>
                <select
                  value={formData.topicId}
                  onChange={(e) => setFormData({ ...formData, topicId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
                >
                  <option value="">General / None</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Select File *</label>
              <div className="border-2 border-dashed border-lilac-200 rounded-xl p-4 text-center hover:border-lilac-400 transition-colors">
                <input
                  type="file"
                  required
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                <p className="text-[11px] text-slate-400 mt-2">
                  Supports PDF, DOCX, PPTX, Images, Video, ZIP (Max 25MB).
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Description</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional study notes or instructions for students..."
                className="w-full px-3 py-2 rounded-xl border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-lilac-100">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="px-4 py-2 rounded-xl border border-lilac-200 text-slate-600 text-xs font-semibold hover:bg-lilac-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-4 py-2 rounded-xl glass-pill-lilac liquid-shine text-lilac-950 text-xs font-bold disabled:opacity-50"
              >
                {uploading ? "Uploading & Publishing..." : "Upload & Share"}
              </button>
            </div>
          </form>
        </Modal>

        {/* Create Topic Modal */}
        <Modal
          isOpen={showTopicModal}
          onClose={() => setShowTopicModal(false)}
          title="Create Topic Module"
          description="Group materials under chapter or unit topics."
          maxWidth="sm"
        >
          <form onSubmit={handleCreateTopic} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Select Subject *</label>
              <select
                required
                value={topicSubjectId}
                onChange={(e) => setTopicSubjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Topic Module Name *</label>
              <input
                type="text"
                required
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="e.g. Unit 3: Dynamic Programming"
                className="w-full px-3 py-2 rounded-xl border border-lilac-200 text-xs focus:outline-none focus:ring-2 focus:ring-lilac-300/60"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowTopicModal(false)}
                className="px-3 py-1.5 rounded-xl border border-lilac-200 text-slate-600 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl glass-pill-lilac liquid-shine text-lilac-950 text-xs font-bold"
              >
                Create Topic
              </button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirm */}
        <ConfirmDialog
          isOpen={!!deletingMaterial}
          onClose={() => setDeletingMaterial(null)}
          onConfirm={handleDelete}
          title="Delete Material?"
          message={`Are you sure you want to delete '${deletingMaterial?.title}'?`}
          confirmText="Delete"
          isDestructive={true}
        />
      </div>
    </DashboardLayout>
  );
}
