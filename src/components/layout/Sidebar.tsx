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
      title: "User Management",
      items: [
        { name: "Students", href: "/admin/students", icon: GraduationCap },
        { name: "Teachers", href: "/admin/teachers", icon: Users },
      ],
    },
    {
      title: "Academic Structure",
      items: [
        { name: "Courses", href: "/admin/courses", icon: BookOpen },
        { name: "Classes & Batches", href: "/admin/classes", icon: Layers },
        { name: "Subjects", href: "/admin/subjects", icon: FolderKanban },
      ],
    },
    {
      title: "Learning Content",
      items: [
        { name: "AI Assistant", href: "/student/assistant", icon: Sparkles },
        { name: "Materials", href: "/admin/materials", icon: FileText },
        { name: "Assignments", href: "/admin/assignments", icon: FileCheck },
        { name: "Announcements", href: "/admin/announcements", icon: Megaphone },
      ],
    },
    {
      title: "System & Settings",
      items: [
        { name: "Activity Logs", href: "/admin/activity", icon: Activity },
        { name: "Settings", href: "/admin/settings", icon: Settings },
        { name: "My Profile", href: "/admin/profile", icon: User },
      ],
    },
  ];

  const teacherNav: NavSection[] = [
    {
      items: [
        { name: "Dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
        { name: "My Classes", href: "/teacher/classes", icon: Layers },
        { name: "My Students", href: "/teacher/students", icon: GraduationCap },
        { name: "Assigned Subjects", href: "/teacher/subjects", icon: FolderKanban },
      ],
    },
    {
      title: "Teaching & Grading",
      items: [
        { name: "AI Assistant", href: "/student/assistant", icon: Sparkles },
        { name: "Learning Materials", href: "/teacher/materials", icon: FileText },
        { name: "Assignments", href: "/teacher/assignments", icon: FileCheck },
        { name: "Submissions & Grading", href: "/teacher/submissions", icon: Award },
        { name: "Announcements", href: "/teacher/announcements", icon: Megaphone },
        { name: "Student Progress", href: "/teacher/progress", icon: TrendingUp },
      ],
    },
    {
      title: "Account",
      items: [{ name: "My Profile", href: "/teacher/profile", icon: User }],
    },
  ];

  const studentNav: NavSection[] = [
    {
      items: [
        { name: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
        { name: "My Courses & Classes", href: "/student/courses", icon: BookOpen },
        { name: "My Subjects", href: "/student/subjects", icon: FolderKanban },
      ],
    },
    {
      title: "Learning Hub",
      items: [
        { name: "AI Assistant", href: "/student/assistant", icon: Sparkles },
        { name: "Materials & Notes", href: "/student/materials", icon: FileText },
        { name: "My Assignments", href: "/student/assignments", icon: FileCheck },
        { name: "Announcements", href: "/student/announcements", icon: Megaphone },
        { name: "Grades & Feedback", href: "/student/grades", icon: Award },
        { name: "Academic Progress", href: "/student/progress", icon: TrendingUp },
      ],
    },
    {
      title: "Account",
      items: [{ name: "My Profile", href: "/student/profile", icon: User }],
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
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm md:hidden animate-fade-in"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 w-64 bg-slate-900 text-slate-300 flex flex-col transition-transform duration-300 ease-in-out md:static md:translate-x-0 border-r border-slate-800",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800 bg-slate-950/40">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-base text-white tracking-tight">LMS</span>
          </Link>
          <button
            onClick={onClose}
            className="md:hidden text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          {sections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              {section.title && (
                <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-500 uppercase mb-2">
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
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 group",
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 font-bold"
                        : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4 transition-colors",
                        isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                      )}
                    />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom Role Banner */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/30">
          <div className="flex items-center gap-3 px-2 py-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-400 font-mono tracking-wide uppercase">
                {user?.role} ACCESS
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
