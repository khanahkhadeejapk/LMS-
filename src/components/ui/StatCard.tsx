import React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "glass-panel glass-panel-hover p-5 rounded-3xl flex flex-col justify-between",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-lilac-900/70 truncate">{title}</span>
        <div className="w-8 h-8 rounded-xl glass-pill-solid flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-lilac-800" />
        </div>
      </div>
      <div className="mt-4">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-2xl sm:text-3xl font-semibold text-lilac-950 tracking-[-0.03em]">
            {value}
          </span>
          {trend && (
            <span
              className={cn(
                "text-[11px] font-medium px-2 py-0.5 rounded-full border",
                trend.isPositive
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                  : "bg-amber-50 text-amber-700 border-amber-200/70"
              )}
            >
              {trend.value}
            </span>
          )}
        </div>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
    </div>
  );
}
