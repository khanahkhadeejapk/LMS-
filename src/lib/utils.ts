import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, isAfter, isBefore, addDays } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "-";
  try {
    return format(new Date(date), "MMM d, yyyy");
  } catch {
    return "-";
  }
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "-";
  try {
    return format(new Date(date), "MMM d, yyyy h:mm a");
  } catch {
    return "-";
  }
}

export function formatRelativeTime(date: string | Date | null | undefined): string {
  if (!date) return "-";
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return "-";
  }
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function getDeadlineStatus(dueDate: string | Date, isSubmitted = false) {
  if (isSubmitted) return { label: "Submitted", color: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  const due = new Date(dueDate);
  const now = new Date();

  if (isBefore(due, now)) {
    return { label: "Overdue", color: "bg-rose-50 text-rose-700 border-rose-200" };
  }
  if (isBefore(due, addDays(now, 1))) {
    return { label: "Due Today", color: "bg-amber-50 text-amber-700 border-amber-200" };
  }
  if (isBefore(due, addDays(now, 3))) {
    return { label: "Due Soon", color: "bg-blue-50 text-blue-700 border-blue-200" };
  }
  return { label: "Upcoming", color: "bg-slate-50 text-slate-700 border-slate-200" };
}

export function getFileIconColor(fileType: string): string {
  const type = fileType.toLowerCase();
  if (type.includes("pdf")) return "text-rose-500 bg-rose-50";
  if (type.includes("doc")) return "text-blue-500 bg-blue-50";
  if (type.includes("ppt")) return "text-orange-500 bg-orange-50";
  if (type.includes("video") || type.includes("mp4")) return "text-purple-500 bg-purple-50";
  if (type.includes("image") || type.includes("png") || type.includes("jpg")) return "text-emerald-500 bg-emerald-50";
  return "text-slate-500 bg-slate-50";
}
