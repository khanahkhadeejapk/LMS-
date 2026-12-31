"use client";

import React from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { AttendanceManager } from "@/components/attendance/AttendanceManager";

export default function TeacherAttendancePage() {
  return (
    <DashboardLayout allowedRoles={["TEACHER"]}>
      <AttendanceManager role="TEACHER" />
    </DashboardLayout>
  );
}
