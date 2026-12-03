"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  FileText,
  Eye,
  EyeOff,
  ExternalLink,
  Pencil,
  AlertCircle,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import {
  extractDriveFileId,
  formatDateID,
  formatFileSize,
  getDriveExternalUrl,
  getDrivePreviewUrl,
} from "@/lib/utils";
import type { ArchiveWithEmployee } from "@/types";

interface ArchivePreviewModalProps {
  archive: ArchiveWithEmployee | null;
  isOpen: boolean;
  canManage?: boolean;
  onClose: () => void;
  onEdit: (archive: ArchiveWithEmployee) => void;
}

export function ArchivePreviewModal({
  archive,
  isOpen,
  canManage = false,
  onClose,
  onEdit,
}: ArchivePreviewModalProps) {
  const [showIframe, setShowIframe] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowIframe(false);
    } else if (archive?.driveViewUrl || archive?.driveFileId) {
      setShowIframe(false);
    }
  }, [isOpen, archive?.id, archive?.driveViewUrl, archive?.driveFileId]);

  if (!archive) return null;

  const resolvedFileId =
    archive.driveFileId ||
    (archive.driveViewUrl ? extractDriveFileId(archive.driveViewUrl) : null);

  const iframeSrc = resolvedFileId
    ? getDrivePreviewUrl(resolvedFileId)
    : archive.driveViewUrl;

  const externalDriveUrl = resolvedFileId
    ? getDriveExternalUrl(resolvedFileId)
    : archive.driveViewUrl;

  const sizeLabel = formatFileSize(archive.fileSize);
  const sourceLabel =
    archive.fileSource === "LOCAL_UPLOAD"
      ? "Tersimpan di Google Drive SMPN 7"
      : "Tautan Google Drive";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClassName={showIframe ? "max-w-4xl" : "max-w-2xl"}
    >
      {/* macOS QuickLook Header */}
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-black/[0.06] bg-black/[0.03] px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 sm:flex">
              <span className="traffic-dot border border-[#E0443E] bg-[#FF5F56]" />
              <span className="traffic-dot border border-[#DEA123] bg-[#FFBD2E]" />
              <span className="traffic-dot border border-[#1AAB29] bg-[#27C93F]" />
            </div>
            <span className="inline-block rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              {archive.category}
            </span>
          </div>
          <h3 className="mt-2.5 break-words font-mono text-base font-bold tracking-tight tabular-nums text-neutral-900 sm:text-lg dark:text-white">
            {archive.docNumber}
          </h3>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            {archive.employee.name} &bull;{" "}
            <span className="font-mono tabular-nums">
              NIP {archive.employee.nip}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal pratinjau"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.06] text-neutral-500 transition hover:bg-black/15 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/20 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="space-y-5 overflow-y-auto px-6 py-5">
        {/* File Attachment Card */}
        <div className="rounded-2xl border border-black/[0.06] bg-black/[0.025] p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-500/20 bg-rose-500/10 text-[#FF453A]">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-neutral-900 dark:text-white">
                  {archive.fileName || "Lampiran Dokumen Digital"}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  {iframeSrc
                    ? `${sourceLabel}${sizeLabel ? ` • ${sizeLabel}` : ""}`
                    : "Belum ada berkas Google Drive yang dilampirkan"}
                </p>
              </div>
            </div>

            {iframeSrc && (
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant={showIframe ? "primary" : "outline"}
                  size="sm"
                  onClick={() => setShowIframe((prev) => !prev)}
                  leftIcon={
                    showIframe ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )
                  }
                >
                  {showIframe ? "Tutup Pratinjau" : "Pratinjau File"}
                </Button>
                {externalDriveUrl && (
                  <a
                    href={externalDriveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Buka di Google Drive"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-blue-500/25 bg-blue-500/10 px-3 text-[11px] font-semibold text-blue-600 transition hover:bg-blue-500/20 dark:text-blue-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Buka Drive</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Inline Google Drive Iframe Viewer */}
          {showIframe && iframeSrc && (
            <div className="mt-4 space-y-2">
              <div className="overflow-hidden rounded-2xl border border-black/10 bg-black/5 dark:border-white/10 dark:bg-black/40">
                <iframe
                  src={iframeSrc}
                  title={`Pratinjau ${archive.fileName || archive.docNumber}`}
                  className="h-[56vh] w-full bg-white"
                  allow="autoplay"
                />
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                Jika pratinjau tidak muncul karena izin akun Google Drive, klik tombol Buka Drive di atas.
              </p>
            </div>
          )}
        </div>

        {/* 2-Column Metadata Grid */}
        <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Nama Lengkap Pegawai
            </p>
            <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-white">
              {archive.employee.name}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              NIP / ID Pegawai
            </p>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-neutral-900 dark:text-white">
              {archive.employee.nip}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Jabatan
            </p>
            <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-white">
              {archive.employee.position}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Divisi / Unit Kerja
            </p>
            <p className="mt-1 text-sm font-semibold text-neutral-900 dark:text-white">
              {archive.employee.division}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Tanggal Terbit
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-neutral-900 dark:text-white">
              {formatDateID(archive.issueDate)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Masa Berlaku
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-neutral-900 dark:text-white">
              {archive.isLifetime
                ? "Seumur Hidup"
                : formatDateID(archive.expiryDate)}
            </p>
          </div>

          <div className="sm:col-span-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Status Verifikasi
            </p>
            <div className="mt-1.5">
              <StatusBadge status={archive.status} />
            </div>
          </div>
        </div>

        {/* Catatan Arsip Callout */}
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3.5">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            Catatan Arsip:
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/85">
            {archive.notes?.trim()
              ? archive.notes
              : "Tidak ada catatan tambahan untuk arsip ini."}
          </p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex shrink-0 items-center justify-between border-t border-black/[0.06] bg-black/[0.02] px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.02]">
        {canManage ? (
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(archive);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A84FF] transition hover:brightness-110 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            Ubah Data Arsip Ini
          </button>
        ) : (
          <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
            Mode pratinjau (hanya pembuat arsip / admin yang dapat mengubah)
          </span>
        )}

        <Button variant="outline" size="sm" onClick={onClose}>
          Tutup
        </Button>
      </div>
    </Modal>
  );
}
