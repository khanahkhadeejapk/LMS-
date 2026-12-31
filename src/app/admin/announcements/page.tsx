"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/context/ToastContext";
import {
  Megaphone,
  Plus,
  Trash2,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [deletingAnnouncement, setDeletingAnnouncement] = useState<any>(null);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    targetType: "ALL",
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

  useEffect(() => {
    fetchAnnouncements();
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
        showToast("Announcement broadcasted successfully!");
        setShowAddModal(false);
        setFormData({
          title: "",
          content: "",
          targetType: "ALL",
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
        showToast("Announcement removed");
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
    <DashboardLayout allowedRoles={["ADMIN"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Institutional Announcements</h1>
            <p className="text-xs text-slate-500 mt-1">
              Broadcast critical updates, exam schedules, and academic bulletins to students and staff.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Publish Announcement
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
              No announcements published yet.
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

                  <p className="text-[11px] text-slate-400 pt-1">
                    Published by <span className="font-semibold text-slate-700">{item.author?.name}</span> ({item.author?.role})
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

        {/* Create Announcement Modal */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Publish Platform Announcement"
          description="Send an institutional notice to platform users."
        >
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Headline Title *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Fall 2024 Exam Schedules Released"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Audience Target</label>
                <select
                  value={formData.targetType}
                  onChange={(e) => setFormData({ ...formData, targetType: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                >
                  <option value="ALL">Entire Campus (All Users)</option>
                  <option value="COURSE">Target Course</option>
                  <option value="CLASS">Target Class</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Priority Level</label>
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

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Announcement Body *</label>
              <textarea
                rows={4}
                required
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Write message details..."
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
          message={`Are you sure you want to delete '${deletingAnnouncement?.title}'? It will be removed from all users' dashboards.`}
          confirmText="Delete"
          isDestructive={true}
        />
      </div>
    </DashboardLayout>
  );
}
