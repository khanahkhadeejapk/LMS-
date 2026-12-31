"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import { Megaphone, Plus, Trash2, Calendar } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function TeacherAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [deletingAnnouncement, setDeletingAnnouncement] = useState<any>(null);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    targetType: "CLASS",
    targetClassId: "",
    targetSubjectId: "",
    priority: "NORMAL",
  });
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/announcements");
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.announcements || []);
      }
    } catch {
      showToast("Failed to fetch announcements", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchAcademicData = async () => {
    try {
      const [clsRes, subjRes] = await Promise.all([
        fetch("/api/classes"),
        fetch("/api/subjects"),
      ]);
      if (clsRes.ok) {
        const cData = await clsRes.json();
        setClasses(cData.classes || []);
        if (cData.classes?.[0]?.id) {
          setFormData((prev) => ({ ...prev, targetClassId: cData.classes[0].id }));
        }
      }
      if (subjRes.ok) {
        const sData = await subjRes.json();
        setSubjects(sData.subjects || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    fetchAcademicData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Announcement published to your students!");
        setShowAddModal(false);
        setFormData({
          title: "",
          content: "",
          targetType: "CLASS",
          targetClassId: classes[0]?.id || "",
          targetSubjectId: "",
          priority: "NORMAL",
        });
        fetchAnnouncements();
      } else {
        showToast(data.error || "Failed to publish announcement", "error");
      }
    } catch {
      showToast("Error publishing announcement", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingAnnouncement) return;
    try {
      const res = await fetch(`/api/announcements/${deletingAnnouncement.id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Announcement deleted");
        setDeletingAnnouncement(null);
        fetchAnnouncements();
      } else {
        showToast("Failed to delete", "error");
      }
    } catch {
      showToast("Network error", "error");
    }
  };

  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Class Announcements</h1>
            <p className="text-xs text-slate-500 mt-1">
              Send updates, schedule adjustments, and reminders to your students.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> New Announcement
          </button>
        </div>

        {/* Announcements List */}
        <div className="space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))
          ) : announcements.length === 0 ? (
            <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              No announcements published yet. Click "New Announcement" to broadcast to your students.
            </div>
          ) : (
            announcements.map((item) => (
              <div
                key={item.id}
                className="p-6 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        item.priority === "URGENT"
                          ? "danger"
                          : item.priority === "IMPORTANT"
                          ? "warning"
                          : "blue"
                      }
                      size="sm"
                    >
                      {item.priority}
                    </Badge>
                    <Badge variant="outline" size="sm">
                      Target: {item.targetType}
                    </Badge>
                    <span className="text-xs text-slate-400">• {formatDate(item.createdAt)}</span>
                  </div>

                  <h3 className="font-semibold tracking-[-0.02em] text-base text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {item.content}
                  </p>
                </div>

                <button
                  onClick={() => setDeletingAnnouncement(item)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors self-end sm:self-start"
                  title="Delete Announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Create Modal */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Publish Announcement"
          description="Send a message notice directly to your enrolled students."
        >
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Headline *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Lab Exercise Rescheduled to Thursday"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Audience Scope</label>
                <select
                  value={formData.targetType}
                  onChange={(e) => setFormData({ ...formData, targetType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                >
                  <option value="CLASS">Specific Class Batch</option>
                  <option value="SUBJECT">Specific Subject</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="IMPORTANT">Important</option>
                  <option value="URGENT">Urgent Alert</option>
                </select>
              </div>
            </div>

            {formData.targetType === "CLASS" ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Class Batch</label>
                <select
                  value={formData.targetClassId}
                  onChange={(e) => setFormData({ ...formData, targetClassId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Subject</label>
                <select
                  value={formData.targetSubjectId}
                  onChange={(e) => setFormData({ ...formData, targetSubjectId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Message Content *</label>
              <textarea
                rows={4}
                required
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Write notice instructions or updates..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? "Broadcasting..." : "Broadcast Notice"}
              </button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirm */}
        <ConfirmDialog
          isOpen={!!deletingAnnouncement}
          onClose={() => setDeletingAnnouncement(null)}
          onConfirm={handleDelete}
          title="Delete Announcement?"
          message={`Are you sure you want to delete '${deletingAnnouncement?.title}'?`}
          confirmText="Delete"
          isDestructive={true}
        />
      </div>
    </DashboardLayout>
  );
}
