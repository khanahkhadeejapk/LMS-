"use client";

import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Megaphone, Calendar, AlertCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function StudentAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/announcements")
      .then((res) => res.json())
      .then((data) => setAnnouncements(data.announcements || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout allowedRoles={["STUDENT"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 tracking-tight">Campus & Class Announcements</h1>
          <p className="text-xs text-slate-500 mt-1">
            Stay updated with academic bulletins, schedule notices, and teacher communications.
          </p>
        </div>

        <div className="space-y-4">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))
          ) : announcements.length === 0 ? (
            <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              No current announcements. Check back later for campus notices.
            </div>
          ) : (
            announcements.map((item) => (
              <div
                key={item.id}
                className="p-6 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 transition-all space-y-2.5"
              >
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
                  <span className="text-xs text-slate-400">• {formatDate(item.createdAt)}</span>
                </div>

                <h3 className="font-semibold tracking-[-0.02em] text-base text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                  {item.content}
                </p>

                <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                  Posted by <span className="font-semibold text-slate-700">{item.author?.name}</span> ({item.author?.role})
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
