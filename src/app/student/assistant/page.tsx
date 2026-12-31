"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AIChatPanel } from "@/components/ai/AIChatPanel";

export default function AssistantPage() {
  return (
    <DashboardLayout allowedRoles={["STUDENT", "TEACHER", "ADMIN"]}>
      <div className="h-[calc(100vh-8rem)] min-h-[540px] max-w-4xl mx-auto rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
        <AIChatPanel variant="page" />
      </div>
    </DashboardLayout>
  );
}
