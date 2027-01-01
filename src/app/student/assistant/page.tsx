"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AIChatPanel } from "@/components/ai/AIChatPanel";

export default function AssistantPage() {
  return (
    <DashboardLayout allowedRoles={["STUDENT", "TEACHER", "ADMIN"]}>
      <div className="h-[calc(100vh-9rem)] min-h-[540px] max-w-4xl mx-auto rounded-3xl glass-panel overflow-hidden animate-float-in">
        <AIChatPanel variant="page" />
      </div>
    </DashboardLayout>
  );
}
