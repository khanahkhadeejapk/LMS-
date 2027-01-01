"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  Bell,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  BookOpen,
  CheckCircle2,
  FileText,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { formatRelativeTime } from "@/lib/utils";
import { AIAssistantModal } from "@/components/ai/AIAssistantModal";

interface NavbarProps {
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
}

export function Navbar({ onToggleSidebar, sidebarOpen }: NavbarProps) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAsRead = async (id?: string, markAll = false) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(markAll ? { markAllAsRead: true } : { id }),
      });
      if (res.ok) {
        if (markAll) {
          setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
          setUnreadCount(0);
          showToast("All notifications marked as read");
        } else if (id) {
          setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
          );
          setUnreadCount((c) => Math.max(0, c - 1));
        }
      }
    } catch {
      // ignore
    }
  };

  const getProfileLink = () => {
    if (user?.role === "ADMIN") return "/admin/profile";
    if (user?.role === "TEACHER") return "/teacher/profile";
    return "/student/profile";
  };

  return (
    <header className="sticky top-0 z-40 glass-nav px-4 sm:px-6 h-16 flex items-center justify-between md:mx-3 md:mt-3 md:rounded-2xl md:border md:border-white/60">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-lilac-950 hover:bg-white/45 rounded-xl md:hidden transition-colors apple-press"
          aria-label="Toggle Navigation"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <Link href="/" className="flex items-center gap-2 md:hidden apple-press">
          <div className="w-8 h-8 rounded-xl glass-pill-solid text-lilac-950 flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="font-semibold text-base text-lilac-950 tracking-tight">LMS</span>
        </Link>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* AI Assistant Trigger */}
        <button
          onClick={() => setShowAIAssistant(true)}
          className="glass-pill-solid liquid-shine flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-lilac-950 font-medium text-xs"
          title="Open AI Academic Assistant"
        >
          <Sparkles className="w-3.5 h-3.5 text-lilac-700" />
          <span className="hidden sm:inline">AI Assistant</span>
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="glass-pill p-2 text-lilac-950 rounded-full relative"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-lilac-800 ring-2 ring-white/80" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2.5 w-80 sm:w-96 glass-modal rounded-3xl py-2 z-50 animate-scale-up">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-lilac-100">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-xs text-lilac-950">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-lilac-100 text-lilac-800 rounded-full">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAsRead(undefined, true)}
                    className="text-[11px] font-medium text-lilac-700 hover:text-lilac-950 transition-colors"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-lilac-100">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => !notif.isRead && markAsRead(notif.id)}
                      className={`p-3.5 hover:bg-slate-50 transition-colors cursor-pointer ${
                        !notif.isRead ? "bg-slate-50/70" : ""
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 shrink-0">
                          {notif.type === "GRADE" ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : notif.type === "MATERIAL" ? (
                            <FileText className="w-4 h-4 text-slate-500" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-amber-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-slate-900 truncate">{notif.title}</p>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{notif.message}</p>
                          <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400">
                            <Clock className="w-3 h-3" />
                            <span>{formatRelativeTime(notif.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="glass-pill flex items-center gap-2.5 p-1 pr-3 rounded-full"
          >
            <img
              src={
                user?.avatarUrl ||
                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                  user?.name || "User"
                )}`
              }
              alt={user?.name || "User Avatar"}
              className="w-7 h-7 rounded-full border border-white/90 object-cover"
            />
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-medium text-lilac-950 leading-tight">{user?.name}</span>
              <span className="text-[10px] text-lilac-800/80 capitalize leading-tight">
                {user?.role?.toLowerCase()}
              </span>
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2.5 w-56 glass-modal rounded-3xl py-2 z-50 animate-scale-up">
              <div className="px-4 py-2.5 border-b border-lilac-100">
                <p className="text-xs font-semibold text-lilac-950">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>

              <div className="py-1">
                <Link
                  href={getProfileLink()}
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-lilac-50 hover:text-lilac-950 transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-lilac-500" />
                  My Profile
                </Link>
              </div>

              <div className="border-t border-lilac-100 pt-1">
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    logout();
                  }}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 w-full text-left transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <AIAssistantModal
        isOpen={showAIAssistant}
        onClose={() => setShowAIAssistant(false)}
      />
    </header>
  );
}
