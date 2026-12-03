"use client";

import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Aktifkan Light Mode" : "Aktifkan Dark Mode"}
      title={isDark ? "Ganti ke Light Glass Mode" : "Ganti ke Dark Obsidian Mode"}
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-black/[0.03] text-neutral-700 backdrop-blur-md transition-all duration-200 hover:bg-black/[0.07] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/40 dark:border-white/10 dark:bg-white/[0.06] dark:text-neutral-200 dark:hover:bg-white/[0.12] cursor-pointer",
        className
      )}
    >
      <Sun
        className={cn(
          "h-4 w-4 transition-all duration-200",
          isDark
            ? "rotate-0 scale-100 opacity-100 text-amber-400"
            : "-rotate-90 scale-0 opacity-0 absolute"
        )}
      />
      <Moon
        className={cn(
          "h-4 w-4 transition-all duration-200",
          !isDark
            ? "rotate-0 scale-100 opacity-100 text-neutral-700"
            : "rotate-90 scale-0 opacity-0 absolute"
        )}
      />
    </button>
  );
}
