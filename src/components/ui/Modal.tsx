"use client";

import React, { useEffect } from "react";
import { cn } from "@/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClassName?: string;
  zIndexClassName?: string;
}

export function Modal({
  isOpen,
  onClose,
  children,
  maxWidthClassName = "max-w-2xl",
  zIndexClassName = "z-50",
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 flex items-center justify-center p-4 sm:p-6",
        zIndexClassName
      )}
      role="dialog"
      aria-modal="true"
    >
      {/* Frosted Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-md transition-opacity dark:bg-black/60"
        onClick={onClose}
      />

      {/* macOS Liquid Glass Sheet */}
      <div
        className={cn(
          "relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-3xl border border-white/50 bg-white/80 backdrop-blur-[36px] saturate-[190%] shadow-[0_24px_64px_-12px_rgba(15,23,42,0.22),inset_0_1px_1px_rgba(255,255,255,0.8)] dark:border-white/[0.12] dark:bg-[#121620]/80 dark:shadow-[0_28px_72px_-12px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.14)]",
          maxWidthClassName
        )}
      >
        {children}
      </div>
    </div>
  );
}
