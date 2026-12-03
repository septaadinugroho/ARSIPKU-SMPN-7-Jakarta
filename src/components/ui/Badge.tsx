import React from "react";
import { cn } from "@/lib/utils";
import type { ArchiveStatus } from "@/types";

interface StatusBadgeProps {
  status: ArchiveStatus | string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  let containerStyle =
    "bg-neutral-500/10 text-neutral-700 border-neutral-500/20 dark:text-neutral-300";
  let dotStyle = "bg-neutral-400";

  if (status === "Terverifikasi") {
    containerStyle =
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-400 dark:border-emerald-400/25";
    dotStyle = "bg-[#30D158] shadow-[0_0_8px_#30D158]";
  } else if (status === "Menunggu Verifikasi") {
    containerStyle =
      "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300 dark:border-amber-400/25";
    dotStyle = "bg-[#FFD60A] shadow-[0_0_8px_#FFD60A] animate-pulse";
  } else if (status === "Kedaluwarsa") {
    containerStyle =
      "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-400 dark:border-rose-400/25";
    dotStyle = "bg-[#FF453A] shadow-[0_0_8px_#FF453A]";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold backdrop-blur-md whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]",
        containerStyle,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotStyle)} />
      {status}
    </span>
  );
}

interface CategoryBadgeProps {
  category: string;
  className?: string;
}

export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-black/[0.06] bg-black/[0.04] px-2.5 py-0.5 text-[10px] font-semibold text-neutral-700 dark:border-white/[0.08] dark:bg-white/[0.08] dark:text-neutral-300",
        className
      )}
    >
      {category}
    </span>
  );
}
