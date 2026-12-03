"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  UploadCloud,
  PencilLine,
  AlertTriangle,
  CheckCheck,
  Loader2,
  BellOff,
} from "lucide-react";
import { cn, formatRelativeTimeID } from "@/lib/utils";
import type { AdminNotificationItem, NotificationsResponse } from "@/types";

const READ_STORAGE_KEY = "arsipku-admin-read-notifications";

type NotificationTab = "ALL" | "EXPIRING" | "ACTIVITIES";

interface NotificationCenterProps {
  refreshSignal: number;
  onSelectNotification: (item: AdminNotificationItem) => void;
}

export function NotificationCenter({
  refreshSignal,
  onSelectNotification,
}: NotificationCenterProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>("ALL");
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(READ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setReadIds(
            new Set(parsed.filter((val): val is string => typeof val === "string"))
          );
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const persistReadIds = useCallback((next: Set<string>) => {
    setReadIds(next);
    try {
      const list = Array.from(next).slice(-200);
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as NotificationsResponse;
      setNotifications(data.notifications ?? []);
    } catch (error) {
      console.error("Gagal memuat notifikasi admin:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, refreshSignal]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !readIds.has(item.id)).length,
    [notifications, readIds]
  );

  const expiringCount = useMemo(
    () => notifications.filter((item) => item.type === "EXPIRING").length,
    [notifications]
  );

  const activityCount = useMemo(
    () =>
      notifications.filter(
        (item) => item.type === "UPLOAD" || item.type === "UPDATE"
      ).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (activeTab === "EXPIRING") {
      return notifications.filter((item) => item.type === "EXPIRING");
    }
    if (activeTab === "ACTIVITIES") {
      return notifications.filter(
        (item) => item.type === "UPLOAD" || item.type === "UPDATE"
      );
    }
    return notifications;
  }, [notifications, activeTab]);

  const handleMarkAllRead = () => {
    if (notifications.length === 0) return;
    const next = new Set(readIds);
    notifications.forEach((item) => next.add(item.id));
    persistReadIds(next);
  };

  const handleItemClick = (item: AdminNotificationItem) => {
    if (!readIds.has(item.id)) {
      const next = new Set(readIds);
      next.add(item.id);
      persistReadIds(next);
    }
    setIsOpen(false);
    onSelectNotification(item);
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => {
          const nextOpen = !isOpen;
          setIsOpen(nextOpen);
          if (nextOpen) {
            fetchNotifications();
          }
        }}
        aria-label="Notifikasi Admin"
        title="Notifikasi Admin"
        className={cn(
          "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200/90 bg-black/[0.03] text-slate-700 backdrop-blur-md transition-all duration-200 hover:bg-black/[0.07] hover:text-slate-900 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]/40 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12] cursor-pointer",
          isOpen &&
            "bg-slate-200/75 text-slate-900 dark:bg-white/15 dark:text-white"
        )}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white tabular-nums shadow-[0_0_8px_rgba(244,63,94,0.7)] ring-2 ring-white dark:ring-[#0d1526]">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Liquid Glass Notification Popover */}
      {isOpen && (
        <div className="fixed inset-x-4 top-[72px] z-50 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 text-slate-900 backdrop-blur-2xl saturate-[180%] shadow-[0_24px_60px_-12px_rgba(15,23,42,0.18),0_4px_16px_-4px_rgba(15,23,42,0.08)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2.5 sm:w-[400px] dark:border-white/10 dark:bg-[#0d1526]/95 dark:text-slate-100 dark:shadow-[0_28px_68px_-12px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.1)]">
          {/* Popover Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/80 px-3.5 py-3 sm:px-4 sm:py-3.5 dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <h3 className="truncate text-xs font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Notifikasi Admin
              </h3>
              <span
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums",
                  unreadCount > 0
                    ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                    : "border-slate-200 bg-slate-100 text-slate-700 dark:border-white/10 dark:bg-white/10 dark:text-slate-300"
                )}
              >
                {unreadCount > 0
                  ? `${unreadCount} Baru`
                  : `${notifications.length} Total`}
              </span>
            </div>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold text-blue-600 transition hover:bg-blue-50 hover:text-blue-700 disabled:pointer-events-none disabled:text-slate-400 disabled:opacity-60 sm:px-2.5 dark:text-blue-400 dark:hover:bg-blue-500/15 dark:hover:text-blue-300 dark:disabled:text-slate-500 cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Tandai Dibaca</span>
            </button>
          </div>

          {/* Segmented Filter Tabs */}
          <div className="border-b border-slate-200/75 bg-slate-50/50 px-2.5 py-2 sm:px-3 dark:border-white/10 dark:bg-white/[0.02]">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200/80 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-slate-950/60">
              <button
                type="button"
                onClick={() => setActiveTab("ALL")}
                className={cn(
                  "min-w-0 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-semibold transition sm:px-2 sm:text-[11px] cursor-pointer",
                  activeTab === "ALL"
                    ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5 dark:bg-white/15 dark:text-white dark:ring-white/10"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-100"
                )}
              >
                Semua ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("EXPIRING")}
                className={cn(
                  "min-w-0 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-semibold transition sm:px-2 sm:text-[11px] cursor-pointer",
                  activeTab === "EXPIRING"
                    ? "bg-white text-amber-800 shadow-sm ring-1 ring-amber-500/20 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/25"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-100"
                )}
              >
                H-30 ({expiringCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("ACTIVITIES")}
                className={cn(
                  "min-w-0 truncate rounded-lg px-1.5 py-1.5 text-[10px] font-semibold transition sm:px-2 sm:text-[11px] cursor-pointer",
                  activeTab === "ACTIVITIES"
                    ? "bg-white text-blue-700 shadow-sm ring-1 ring-blue-500/20 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-blue-400/25"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-100"
                )}
              >
                Aktivitas ({activityCount})
              </button>
            </div>
          </div>

          {/* Notification Items List */}
          <div className="max-h-[min(60vh,20rem)] divide-y divide-slate-200/70 overflow-y-auto overflow-x-hidden dark:divide-white/10">
            {isLoading && notifications.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-600 dark:text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600 dark:text-blue-400" />
                <span>Memuat notifikasi...</span>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">
                  <BellOff className="h-4 w-4" />
                </div>
                <p className="mt-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Belum ada notifikasi
                </p>
                <p className="mt-0.5 text-[11px] break-words text-slate-600 dark:text-slate-400">
                  Aktivitas unggah, edit, dan peringatan H-30 akan muncul di sini.
                </p>
              </div>
            ) : (
              filteredNotifications.map((item) => {
                const isUnread = !readIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={cn(
                      "flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-slate-100/80 sm:gap-3 sm:px-4 dark:hover:bg-white/[0.06] cursor-pointer",
                      isUnread && "bg-blue-50/75 dark:bg-blue-500/10"
                    )}
                  >
                    {/* Color-coded Icon */}
                    <div
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                        item.type === "UPLOAD" &&
                          "border border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-400",
                        item.type === "UPDATE" &&
                          "border border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400",
                        item.type === "EXPIRING" &&
                          "border border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400"
                      )}
                    >
                      {item.type === "UPLOAD" && (
                        <UploadCloud className="h-4 w-4" />
                      )}
                      {item.type === "UPDATE" && (
                        <PencilLine className="h-4 w-4" />
                      )}
                      {item.type === "EXPIRING" && (
                        <AlertTriangle className="h-4 w-4" />
                      )}
                    </div>

                    {/* Message Body */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </span>
                        {item.type === "EXPIRING" &&
                        item.daysRemaining !== null ? (
                          <span className="shrink-0 whitespace-nowrap rounded-md bg-amber-100/90 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                            {`H-${item.daysRemaining} Hari`}
                          </span>
                        ) : (
                          <span className="shrink-0 whitespace-nowrap text-[10px] font-medium tabular-nums text-slate-600 dark:text-slate-400">
                            {formatRelativeTimeID(item.timestamp)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 break-words text-[11px] leading-snug text-slate-700 dark:text-slate-300">
                        {item.message}
                      </p>
                      {item.performedByEmail && (
                        <p className="mt-1 break-words text-[10px] font-medium text-slate-600 dark:text-slate-400">
                          oleh {item.performedByEmail}
                        </p>
                      )}
                    </div>

                    {isUnread && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600 shadow-[0_0_6px_rgba(37,99,235,0.65)] dark:bg-[#0A84FF]" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Popover Footer */}
          <div className="flex items-center justify-between gap-2.5 border-t border-slate-200/80 bg-slate-50/85 px-3.5 py-2.5 sm:px-4 dark:border-white/10 dark:bg-white/[0.03]">
            <span className="min-w-0 flex-1 break-words text-[10px] leading-snug font-medium text-slate-600 dark:text-slate-400">
              Sinkron otomatis dengan aktivitas &amp; masa berlaku arsip
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200/80 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
