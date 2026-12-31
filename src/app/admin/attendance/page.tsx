"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AttendanceManager } from "@/components/attendance/AttendanceManager";

export default function AdminAttendancePage() {
  return (
    <DashboardLayout allowedRoles={["ADMIN"]}>
      <AttendanceManager role="ADMIN" />
    </DashboardLayout>
  );
}
