"use client";

import React, { useRef } from "react";
import {
  Search,
  RotateCcw,
  Building2,
  FileText,
  ChevronDown,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DOCUMENT_CATEGORIES, EMPLOYEE_DIVISIONS } from "@/types";

export type ArchiveOwnershipFilter = "ALL" | "MINE";

interface FilterBarProps {
  isAdmin?: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  division: string;
  onDivisionChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  ownershipFilter?: ArchiveOwnershipFilter;
  onOwnershipFilterChange?: (value: ArchiveOwnershipFilter) => void;
  totalArchiveCount?: number;
  myArchiveCount?: number;
  divisions?: readonly string[];
  categories?: readonly string[];
  onResetFilters: () => void;
}

export function FilterBar({
  isAdmin = true,
  search,
  onSearchChange,
  division,
  onDivisionChange,
  category,
  onCategoryChange,
  ownershipFilter = "ALL",
  onOwnershipFilterChange,
  totalArchiveCount = 0,
  myArchiveCount = 0,
  divisions = EMPLOYEE_DIVISIONS,
  categories = DOCUMENT_CATEGORIES,
  onResetFilters,
}: FilterBarProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const hasActiveFilter =
    search.trim().length > 0 ||
    division !== "" ||
    category !== "" ||
    (!isAdmin && ownershipFilter !== "ALL");

  return (
    <div className="liquid-glass space-y-2.5 rounded-2xl p-2.5 sm:p-3">
      {!isAdmin && onOwnershipFilterChange && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div
            role="tablist"
            aria-label="Filter kepemilikan arsip"
            className="inline-flex rounded-full border border-black/[0.08] bg-black/[0.04] p-0.5 dark:border-white/10 dark:bg-white/[0.05]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={ownershipFilter === "ALL"}
              onClick={() => onOwnershipFilterChange("ALL")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                ownershipFilter === "ALL"
                  ? "bg-white text-[#0A84FF] shadow-xs dark:bg-white/15 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
              )}
            >
              <span>Semua Arsip</span>
              <span className="rounded-full bg-black/[0.06] px-1.5 py-0.5 text-[10px] tabular-nums dark:bg-white/10">
                {totalArchiveCount}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={ownershipFilter === "MINE"}
              onClick={() => onOwnershipFilterChange("MINE")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                ownershipFilter === "MINE"
                  ? "bg-white text-[#0A84FF] shadow-xs dark:bg-white/15 dark:text-white"
                  : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
              )}
            >
              <span>Arsip Saya</span>
              <span className="rounded-full bg-[#0A84FF]/15 px-1.5 py-0.5 text-[10px] tabular-nums text-[#0A84FF] dark:bg-[#0A84FF]/25 dark:text-blue-300">
                {myArchiveCount}
              </span>
            </button>
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Anda hanya dapat melihat, mengedit, dan menghapus dokumen milik sendiri
          </span>
        </div>
      )}

      <div className="flex flex-col items-center gap-2.5 md:flex-row">
        {/* Live Search Field */}
        <div className="relative w-full md:flex-1">
          <Search
            strokeWidth={1.8}
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 dark:text-neutral-400"
          />
          <input
            id="filter-search-input"
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama pegawai, NIP 18 digit, atau nomor surat..."
            className="h-10 w-full rounded-xl border border-black/[0.06] bg-black/[0.04] pl-10 pr-9 text-xs text-[#1D1D1F] placeholder:text-neutral-400 transition-all focus:border-[#0A84FF] focus:bg-white/80 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/35 sm:text-sm dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:placeholder:text-neutral-500 dark:focus:bg-white/[0.09]"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                searchInputRef.current?.focus();
              }}
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition-colors hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            >
              <XCircle className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dropdown Divisi (5 Kategori Baku) */}
        <div className="relative w-full shrink-0 md:w-56">
          <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <select
            value={division}
            onChange={(e) => onDivisionChange(e.target.value)}
            aria-label="Filter Divisi atau Unit Kerja"
            className="h-10 w-full appearance-none rounded-xl border border-black/[0.06] bg-black/[0.04] pl-9 pr-8 text-xs font-medium text-neutral-800 transition-all focus:border-[#0A84FF] focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/35 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 cursor-pointer"
          >
            <option value="">Semua Divisi / Unit Kerja</option>
            {divisions.map((div) => (
              <option key={div} value={div}>
                {div}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
        </div>

        {/* Dropdown Kategori Dokumen (7 Kategori Baku) */}
        <div className="relative w-full shrink-0 md:w-64">
          <FileText className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Filter Kategori Dokumen"
            className="h-10 w-full appearance-none rounded-xl border border-black/[0.06] bg-black/[0.04] pl-9 pr-8 text-xs font-medium text-neutral-800 transition-all focus:border-[#0A84FF] focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/35 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 cursor-pointer"
          >
            <option value="">Semua Kategori Dokumen</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
        </div>

        {/* Reset Filter Button */}
        {hasActiveFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            title="Reset semua filter"
            className={cn(
              "inline-flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-600 transition-all hover:bg-rose-500/20 active:scale-95 md:w-auto dark:text-rose-400 cursor-pointer"
            )}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
