import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "purple" | "blue" | "outline";
  className?: string;
  size?: "sm" | "md";
}

export function Badge({ children, variant = "default", className, size = "md" }: BadgeProps) {
  const variantStyles = {
    default: "bg-slate-100 text-slate-700 border-slate-200/80",
    success: "bg-emerald-50/80 text-emerald-700 border-emerald-200/70",
    warning: "bg-amber-50/80 text-amber-700 border-amber-200/70",
    danger: "bg-rose-50/80 text-rose-700 border-rose-200/70",
    purple: "bg-slate-100 text-slate-700 border-slate-200/80",
    blue: "bg-indigo-50/70 text-indigo-700 border-indigo-200/70",
    outline: "border-slate-200 text-slate-600 bg-white",
  };

  const sizeStyles = {
    sm: "px-2 py-0.5 text-[11px] font-medium",
    md: "px-2.5 py-0.5 text-xs font-medium",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border transition-colors",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {children}
    </span>
  );
}
