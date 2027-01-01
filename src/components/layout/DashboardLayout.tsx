"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";
import { LiquidBackdrop } from "@/components/ui/LiquidBackdrop";

interface DashboardLayoutProps {
  children: React.ReactNode;
  allowedRoles?: ("ADMIN" | "TEACHER" | "STUDENT")[];
}

export function DashboardLayout({ children, allowedRoles }: DashboardLayoutProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login");
      } else if (allowedRoles && !allowedRoles.includes(user.role)) {
        const redirectPath =
          user.role === "ADMIN"
            ? "/admin/dashboard"
            : user.role === "TEACHER"
            ? "/teacher/dashboard"
            : "/student/dashboard";
        router.push(redirectPath);
      }
    }
  }, [user, loading, router, allowedRoles]);

  if (loading) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-4">
        <LiquidBackdrop variant="light" />
        <div className="relative z-10 w-7 h-7 border-2 border-lilac-200 border-t-lilac-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user || (allowedRoles && !allowedRoles.includes(user.role))) {
    return null;
  }

  return (
    <div className="dashboard-light min-h-screen relative text-lilac-950 flex flex-col md:flex-row selection:bg-lilac-300 selection:text-lilac-950">
      <LiquidBackdrop variant="light" />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <Navbar
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          sidebarOpen={sidebarOpen}
        />

        <main className="flex-1 p-5 sm:p-7 lg:p-8 max-w-6xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
