"use client";

import React from "react";
import { Eye, Pencil, Trash2, FolderOpen, Plus, Lock } from "lucide-react";
import { CategoryBadge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { canManageArchive, formatDateID, isArchiveOwner } from "@/lib/utils";
import type { ArchiveWithEmployee } from "@/types";

interface ArchiveTableProps {
  archives: ArchiveWithEmployee[];
  totalCount: number;
  isAdmin: boolean;
  currentUserEmail: string | null;
  isLoading?: boolean;
  onPreview: (archive: ArchiveWithEmployee) => void;
  onEdit: (archive: ArchiveWithEmployee) => void;
  onDelete: (archive: ArchiveWithEmployee) => void;
  onAddNew: () => void;
  onResetFilters: () => void;
}

export function ArchiveTable({
  archives,
  totalCount,
  isAdmin,
  currentUserEmail,
  isLoading = false,
  onPreview,
  onEdit,
  onDelete,
  onAddNew,
  onResetFilters,
}: ArchiveTableProps) {
  return (
    <div className="liquid-glass overflow-hidden rounded-3xl">
      {/* Table Subheader */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] bg-black/[0.015] px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.015]">
        <div className="flex items-center gap-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
            Arsip Kepegawaian Aktif
          </h3>
          <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-neutral-700 dark:bg-white/10 dark:text-neutral-300">
            {archives.length} berkas
          </span>
        </div>

        {/* Specular Legend Status Pills */}
        <div className="flex flex-wrap items-center gap-3.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#30D158] shadow-[0_0_8px_rgba(48,209,88,0.65)]" />
            Terverifikasi
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FFD60A] shadow-[0_0_8px_rgba(255,214,10,0.65)]" />
            Menunggu
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FF453A] shadow-[0_0_8px_rgba(255,69,58,0.65)]" />
            Kedaluwarsa
          </span>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="divide-y divide-black/[0.04] px-6 py-4 dark:divide-white/[0.06]">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex animate-pulse items-center justify-between gap-4 py-4"
            >
              <div className="flex-1 space-y-2">
                <div className="h-4 w-48 rounded-lg bg-black/[0.07] dark:bg-white/10" />
                <div className="h-3 w-36 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]" />
              </div>
              <div className="hidden flex-1 space-y-2 md:block">
                <div className="h-4 w-40 rounded-lg bg-black/[0.07] dark:bg-white/10" />
                <div className="h-3 w-32 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]" />
              </div>
              <div className="h-6 w-28 rounded-full bg-black/[0.07] dark:bg-white/10" />
              <div className="h-8 w-24 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]" />
            </div>
          ))}
        </div>
      ) : archives.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="liquid-glass mb-3 flex h-14 w-14 items-center justify-center rounded-3xl text-neutral-400">
            <FolderOpen className="h-6 w-6" />
          </div>
          <h4 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
            {totalCount === 0
              ? isAdmin
                ? "Belum ada data arsip kepegawaian"
                : "Belum Ada Dokumen"
              : "Tidak ada dokumen yang sesuai"}
          </h4>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            {totalCount === 0
              ? isAdmin
                ? "Mulai tambahkan dokumen arsip pegawai SMPN 7 Jakarta melalui tombol Tambah Arsip."
                : "Belum ada dokumen yang diunggah. Silakan klik + Tambah Arsip untuk mengunggah berkas Anda."
              : "Coba sesuaikan kata kunci pencarian atau ganti filter divisi dan kategori."}
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {totalCount === 0 ? (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={onAddNew}
              >
                {isAdmin ? "Tambah Arsip Pertama" : "Tambah Arsip"}
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={onResetFilters}>
                Reset Filter Pencarian
              </Button>
            )}
          </div>
        </div>
      ) : (
        /* Data Table */
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left text-xs">
            <thead>
              <tr className="select-none border-b border-black/[0.05] bg-black/[0.02] text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-neutral-400">
                <th className="px-6 py-3.5">Pegawai &amp; NIP</th>
                <th className="px-4 py-3.5">Jabatan &amp; Divisi</th>
                <th className="px-4 py-3.5">Kategori &amp; Nomor Dokumen</th>
                <th className="px-4 py-3.5">Tgl Terbit &amp; Masa Berlaku</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
              {archives.map((item) => {
                const isOwner =
                  item.isOwner ??
                  isArchiveOwner(currentUserEmail, item.createdByEmail);
                const canManage =
                  isAdmin ||
                  isOwner ||
                  canManageArchive({
                    isAdmin,
                    currentUserEmail,
                    createdByEmail: item.createdByEmail,
                  });

                return (
                <tr
                  key={item.id}
                  className="group transition-colors hover:bg-black/[0.025] dark:hover:bg-white/[0.035]"
                >
                  {/* Pegawai & NIP */}
                  <td className="px-6 py-3.5 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                        {item.employee.name}
                      </span>
                      {isOwner && (
                        <span className="inline-flex items-center rounded-full border border-[#0A84FF]/25 bg-[#0A84FF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0A84FF] dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300">
                          Milik Saya
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] tracking-tight tabular-nums text-neutral-400 dark:text-neutral-500">
                      <span>NIP:</span>
                      {canManage ? (
                        <span className="text-neutral-600 dark:text-neutral-300">
                          {item.employee.nip}
                        </span>
                      ) : (
                        <span
                          title="NIP disensor untuk privasi pemilik dokumen"
                          className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400"
                        >
                          <span className="blur-[3px] select-none">
                            {item.employee.nip}
                          </span>
                          <Lock className="h-3 w-3 shrink-0 text-neutral-400 dark:text-neutral-500" />
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Jabatan & Divisi */}
                  <td className="px-4 py-3.5 align-top">
                    <div className="font-medium text-neutral-800 dark:text-neutral-200">
                      {item.employee.position}
                    </div>
                    <div className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                      {item.employee.division}
                    </div>
                  </td>

                  {/* Kategori & No. Dokumen */}
                  <td className="px-4 py-3.5 align-top">
                    <CategoryBadge category={item.category} />
                    <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                      {canManage ? (
                        <span>{item.docNumber}</span>
                      ) : (
                        <span
                          title="Nomor dokumen disensor untuk privasi pemilik dokumen"
                          className="inline-flex items-center gap-1"
                        >
                          <span className="blur-[3px] select-none">
                            {item.docNumber}
                          </span>
                          <Lock className="h-3 w-3 shrink-0 text-neutral-400 dark:text-neutral-500" />
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Tanggal Terbit & Masa Berlaku */}
                  <td className="px-4 py-3.5 align-top tabular-nums">
                    <div className="font-medium text-neutral-800 dark:text-neutral-200">
                      {item.isLifetime
                        ? "Seumur Hidup"
                        : formatDateID(item.expiryDate)}
                    </div>
                    <div className="mt-0.5 text-[10px] text-neutral-400 dark:text-neutral-500">
                      Terbit: {formatDateID(item.issueDate)}
                    </div>
                  </td>

                  {/* Status Badge */}
                  <td className="px-4 py-3.5 align-middle">
                    <StatusBadge status={item.status} />
                  </td>

                  {/* Aksi */}
                  <td className="px-6 py-3.5 align-middle text-right">
                    {canManage ? (
                      <div className="inline-flex items-center gap-1.5 opacity-85 transition group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => onPreview(item)}
                          title="Lihat Detail & Pratinjau Dokumen"
                          className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.03] text-neutral-600 transition hover:bg-black/[0.08] active:scale-95 dark:bg-white/[0.06] dark:text-neutral-300 dark:hover:bg-white/15 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          title="Edit Data Arsip"
                          className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.03] text-neutral-600 transition hover:bg-black/[0.08] active:scale-95 dark:bg-white/[0.06] dark:text-neutral-300 dark:hover:bg-white/15 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          title="Hapus Data Arsip"
                          className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 transition hover:bg-rose-500/20 active:scale-95 dark:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span
                        title="Hanya pemilik dokumen atau Admin yang dapat mengakses"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.06] bg-black/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-neutral-400 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-neutral-500"
                      >
                        <Lock className="h-3 w-3" />
                        <span>Terkunci</span>
                      </span>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
