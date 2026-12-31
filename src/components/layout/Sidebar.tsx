"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  FolderKanban,
  FileText,
  FileCheck,
  Megaphone,
  Activity,
  Settings,
  User,
  Layers,
  Award,
  CalendarCheck,
  TrendingUp,
  X,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavSection {
  title?: string;
  items: {
    name: string;
    href: string;
    icon: React.ElementType;
  }[];
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const adminNav: NavSection[] = [
    {
      items: [
        { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      ],
    },
    {
      title: "Users",
      items: [
        { name: "Students", href: "/admin/students", icon: GraduationCap },
        { name: "Teachers", href: "/admin/teachers", icon: Users },
      ],
    },
    {
      title: "Academics",
      items: [
        { name: "Courses", href: "/admin/courses", icon: BookOpen },
        { name: "Classes & Batches", href: "/admin/classes", icon: Layers },
        { name: "Subjects", href: "/admin/subjects", icon: FolderKanban },
        { name: "Attendance", href: "/admin/attendance", icon: CalendarCheck },
      ],
    },
    {
      title: "Content",
      items: [
        { name: "AI Assistant", href: "/student/assistant", icon: Sparkles },
        { name: "Materials", href: "/admin/materials", icon: FileText },
        { name: "Assignments", href: "/admin/assignments", icon: FileCheck },
        { name: "Announcements", href: "/admin/announcements", icon: Megaphone },
      ],
    },
    {
      title: "System",
      items: [
        { name: "Activity Logs", href: "/admin/activity", icon: Activity },
        { name: "Settings", href: "/admin/settings", icon: Settings },
        { name: "Profile", href: "/admin/profile", icon: User },
      ],
    },
  ];

  const teacherNav: NavSection[] = [
    {
      items: [
        { name: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
        { name: "My Classes", href: "/teacher/classes", icon: Layers },
        { name: "My Students", href: "/teacher/students", icon: GraduationCap },
        { name: "Subjects", href: "/teacher/subjects", icon: FolderKanban },
      ],
    },
    {
      title: "Teaching",
      items: [
        { name: "AI Assistant", href: "/student/assistant", icon: Sparkles },
        { name: "Materials", href: "/teacher/materials", icon: FileText },
        { name: "Assignments", href: "/teacher/assignments", icon: FileCheck },
        { name: "Attendance", href: "/teacher/attendance", icon: CalendarCheck },
        { name: "Grading", href: "/teacher/submissions", icon: Award },
        { name: "Announcements", href: "/teacher/announcements", icon: Megaphone },
        { name: "Progress", href: "/teacher/progress", icon: TrendingUp },
      ],
    },
    {
      title: "Account",
      items: [{ name: "Profile", href: "/teacher/profile", icon: User }],
    },
  ];

  const studentNav: NavSection[] = [
    {
      items: [
        { name: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
        { name: "Courses & Classes", href: "/student/courses", icon: BookOpen },
        { name: "Subjects", href: "/student/subjects", icon: FolderKanban },
      ],
    },
    {
      title: "Learning",
      items: [
        { name: "AI Assistant", href: "/student/assistant", icon: Sparkles },
        { name: "Materials", href: "/student/materials", icon: FileText },
        { name: "Assignments", href: "/student/assignments", icon: FileCheck },
        { name: "Attendance", href: "/student/attendance", icon: CalendarCheck },
        { name: "Announcements", href: "/student/announcements", icon: Megaphone },
        { name: "Grades", href: "/student/grades", icon: Award },
        { name: "Progress", href: "/student/progress", icon: TrendingUp },
      ],
    },
    {
      title: "Account",
      items: [{ name: "Profile", href: "/student/profile", icon: User }],
    },
  ];

  const sections =
    user?.role === "ADMIN"
      ? adminNav
      : user?.role === "TEACHER"
      ? teacherNav
      : studentNav;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm md:hidden animate-fade-in"
        />
      )}

      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 w-60 bg-white text-slate-600 flex flex-col transition-transform duration-200 ease-out md:static md:translate-x-0 border-r border-slate-200/70 shrink-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center transition-transform group-hover:scale-105">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-semibold text-base text-slate-950 tracking-tight">
              LMS
            </span>
          </Link>
          <button
            onClick={onClose}
            className="md:hidden text-slate-400 hover:text-slate-900 p-1 rounded-lg transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {sections.map((section, idx) => (
            <div key={idx} className="space-y-0.5">
              {section.title && (
                <p className="px-3 text-[11px] font-medium text-slate-400 mb-1.5">
                  {section.title}
                </p>
              )}
              {section.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => onClose()}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors",
                      isActive
                        ? "bg-slate-950 text-white"
                        : "text-slate-600 hover:text-slate-950 hover:bg-slate-100/80"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        isActive ? "text-white" : "text-slate-400"
                      )}
                    />
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* User Role Footer */}
        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-2.5 px-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 truncate">
                {user?.name}
              </p>
              <p className="text-[10px] text-slate-400 capitalize">
                {user?.role?.toLowerCase()} portal
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
