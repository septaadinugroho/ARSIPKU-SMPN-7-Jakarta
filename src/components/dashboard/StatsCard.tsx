import React from "react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  microPill?: React.ReactNode;
  valueClassName?: string;
  iconContainerClassName?: string;
  microPillClassName?: string;
}

export function StatsCard({
  title,
  value,
  subtitle,
  icon,
  microPill,
  valueClassName = "text-[#1D1D1F] dark:text-white",
  iconContainerClassName = "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400",
  microPillClassName = "text-neutral-600 dark:text-neutral-300",
}: StatsCardProps) {
  return (
    <div className="liquid-glass liquid-card rounded-3xl p-5">
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          {title}
        </span>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border",
            iconContainerClassName
          )}
        >
          {icon}
        </div>
      </div>

      <div className="relative z-10 mt-4 flex items-baseline justify-between gap-2">
        <span
          className={cn(
            "text-3xl font-bold tracking-tight tabular-nums sm:text-4xl",
            valueClassName
          )}
        >
          {value}
        </span>
        {microPill && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border border-black/[0.06] bg-black/[0.03] px-2 py-0.5 text-[10px] font-semibold dark:border-white/[0.08] dark:bg-white/[0.05]",
              microPillClassName
            )}
          >
            {microPill}
          </span>
        )}
      </div>

      <p className="relative z-10 mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
        {subtitle}
      </p>
    </div>
  );
}
