"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  Link2,
  X,
  CheckCircle2,
  UserCheck,
  ChevronDown,
  CloudOff,
  ShieldCheck,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import {
  DRIVE_PERMISSION_MESSAGE,
  requestGoogleDriveConsent,
} from "@/components/dashboard/DrivePermissionModal";
import {
  VERCEL_SAFE_PROXY_UPLOAD_BYTES,
  resolveUploadMimeType,
  validateDriveUploadMeta,
} from "@/lib/drive-upload";
import {
  cn,
  extractDriveFileId,
  formatFileSize,
  getDrivePreviewUrl,
  toDateInputValue,
} from "@/lib/utils";
import {
  ARCHIVE_STATUS_OPTIONS,
  DOCUMENT_CATEGORIES,
  EMPLOYEE_DIVISIONS,
  type ArchiveFormPayload,
  type ArchiveStatus,
  type ArchiveWithEmployee,
  type DriveUploadResponse,
  type EmployeeDTO,
  type FileSourceType,
} from "@/types";

interface ArchiveFormProps {
  mode: "create" | "edit";
  isOpen: boolean;
  initialData?: ArchiveWithEmployee | null;
  employees: EmployeeDTO[];
  hasDrivePermission?: boolean;
  onRequireDrivePermission?: () => void;
  onClose: () => void;
  onSuccess: (saved: ArchiveWithEmployee, mode: "create" | "edit") => void;
}

const selectClassName =
  "h-10 w-full appearance-none rounded-xl border border-black/10 bg-black/[0.03] pl-3.5 pr-9 text-sm text-[#1D1D1F] transition-all duration-150 focus:border-[#0A84FF] focus:bg-white/80 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/30 dark:border-white/10 dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:focus:border-[#0A84FF] dark:focus:bg-white/[0.09] dark:focus:ring-[#0A84FF]/35 cursor-pointer";

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const raw = await res.text();
  if (!raw.trim()) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function ArchiveForm({
  mode,
  isOpen,
  initialData,
  employees,
  hasDrivePermission = true,
  onRequireDrivePermission,
  onClose,
  onSuccess,
}: ArchiveFormProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("NEW");
  const [nip, setNip] = useState("");
  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [division, setDivision] = useState("");

  const [category, setCategory] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [isLifetime, setIsLifetime] = useState(false);
  const [status, setStatus] = useState<ArchiveStatus>("Terverifikasi");

  const [fileSource, setFileSource] = useState<FileSourceType>("LOCAL_UPLOAD");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [driveInput, setDriveInput] = useState("");
  const [existingDriveFileId, setExistingDriveFileId] = useState<string | null>(
    null
  );
  const [existingDriveViewUrl, setExistingDriveViewUrl] = useState<
    string | null
  >(null);
  const [existingFileSize, setExistingFileSize] = useState<number | null>(null);

  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isActivatingDrive, setIsActivatingDrive] = useState(false);
  const [submitStepLabel, setSubmitStepLabel] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setSelectedFile(null);
    setSubmitStepLabel("");

    if (mode === "edit" && initialData) {
      setSelectedEmployeeId(initialData.employeeId);
      setNip(initialData.employee.nip);
      setName(initialData.employee.name);
      setPosition(initialData.employee.position);

      const isValidDivision = (
        EMPLOYEE_DIVISIONS as readonly string[]
      ).includes(initialData.employee.division);
      setDivision(isValidDivision ? initialData.employee.division : "");

      const isValidCategory = (
        DOCUMENT_CATEGORIES as readonly string[]
      ).includes(initialData.category);
      setCategory(isValidCategory ? initialData.category : "");

      setDocNumber(initialData.docNumber);
      setIssueDate(toDateInputValue(initialData.issueDate));
      setIsLifetime(initialData.isLifetime);
      setExpiryDate(
        initialData.isLifetime ? "" : toDateInputValue(initialData.expiryDate)
      );
      setStatus(
        (ARCHIVE_STATUS_OPTIONS.includes(initialData.status as ArchiveStatus)
          ? initialData.status
          : "Terverifikasi") as ArchiveStatus
      );

      setFileSource(initialData.fileSource);
      setFileName(initialData.fileName ?? "");
      setDriveInput(
        initialData.fileSource === "GOOGLE_DRIVE"
          ? initialData.driveViewUrl || initialData.driveFileId || ""
          : ""
      );
      setExistingDriveFileId(initialData.driveFileId);
      setExistingDriveViewUrl(initialData.driveViewUrl);
      setExistingFileSize(initialData.fileSize);
      setNotes(initialData.notes ?? "");
    } else {
      setSelectedEmployeeId("NEW");
      setNip("");
      setName("");
      setPosition("");
      setDivision("");

      setCategory("");
      setDocNumber("");
      setIssueDate(toDateInputValue(new Date()));
      setExpiryDate("");
      setIsLifetime(false);
      setStatus("Terverifikasi");

      setFileSource("LOCAL_UPLOAD");
      setFileName("");
      setDriveInput("");
      setExistingDriveFileId(null);
      setExistingDriveViewUrl(null);
      setExistingFileSize(null);
      setNotes("");
    }
  }, [isOpen, mode, initialData]);

  const handleEmployeeSelect = (empId: string) => {
    setSelectedEmployeeId(empId);
    if (empId === "NEW") {
      setNip("");
      setName("");
      setPosition("");
      setDivision("");
      return;
    }

    const found = employees.find((emp) => emp.id === empId);
    if (found) {
      setNip(found.nip);
      setName(found.name);
      setPosition(found.position);
      const isValidDivision = (
        EMPLOYEE_DIVISIONS as readonly string[]
      ).includes(found.division);
      setDivision(isValidDivision ? found.division : "");
    }
  };

  const handleFilePicked = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    if (!picked) return;

    const validationError = validateDriveUploadMeta({
      fileName: picked.name,
      fileSize: picked.size,
      mimeType: picked.type,
    });
    if (validationError) {
      setFormError(validationError);
      showToast(validationError, "error");
      event.target.value = "";
      return;
    }

    setFormError(null);
    setSelectedFile(picked);
    if (!fileName.trim()) {
      setFileName(picked.name);
    }
  };

  const handleLifetimeToggle = (checked: boolean) => {
    setIsLifetime(checked);
    if (checked) {
      setExpiryDate("");
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (
      !nip.trim() ||
      !name.trim() ||
      !position.trim() ||
      !division.trim() ||
      !category.trim() ||
      !docNumber.trim() ||
      !issueDate
    ) {
      setFormError("Mohon lengkapi semua kolom wajib bertanda bintang (*).");
      return;
    }

    if (!isLifetime && !expiryDate) {
      setFormError(
        "Isi tanggal Masa Berlaku atau centang opsi Seumur Hidup."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      let finalDriveFileId = existingDriveFileId;
      let finalDriveViewUrl = existingDriveViewUrl;
      let finalFileName = fileName.trim() || null;
      let finalFileSize = existingFileSize;

      if (fileSource === "LOCAL_UPLOAD") {
        if (selectedFile) {
          if (!hasDrivePermission) {
            setFormError(DRIVE_PERMISSION_MESSAGE);
            showToast(DRIVE_PERMISSION_MESSAGE, "error");
            onRequireDrivePermission?.();
            return;
          }

          const validationError = validateDriveUploadMeta({
            fileName: selectedFile.name,
            fileSize: selectedFile.size,
            mimeType: selectedFile.type,
          });
          if (validationError) {
            throw new Error(validationError);
          }

          const finalUploadName = fileName.trim() || selectedFile.name;
          const mimeType = resolveUploadMimeType(
            finalUploadName,
            selectedFile.type
          );

          setSubmitStepLabel("Menyiapkan unggahan ke Google Drive...");
          const sessionRes = await fetch("/api/drive/upload/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: finalUploadName,
              fileSize: selectedFile.size,
              mimeType,
            }),
          });
          const sessionData = await parseJsonSafe<{
            uploadUrl?: string;
            fileName?: string;
            mimeType?: string;
            code?: string;
            error?: string;
          }>(sessionRes);

          if (!sessionRes.ok || !sessionData?.uploadUrl) {
            const isPermissionError =
              sessionData?.code === "DRIVE_PERMISSION_REQUIRED" ||
              sessionRes.status === 403 ||
              /insufficient[_ ]?permission/i.test(sessionData?.error ?? "");

            if (isPermissionError) {
              onRequireDrivePermission?.();
              throw new Error(DRIVE_PERMISSION_MESSAGE);
            }

            throw new Error(
              sessionData?.error ||
                "Gagal menyiapkan sesi unggah ke Google Drive."
            );
          }

          setSubmitStepLabel("Mengunggah file ke Google Drive SMPN 7...");

          let directPutError: unknown = null;
          let putRes: Response | null = null;
          try {
            putRes = await fetch(sessionData.uploadUrl, {
              method: "PUT",
              headers: {
                "Content-Type": sessionData.mimeType || mimeType,
              },
              body: selectedFile,
            });
          } catch (err) {
            directPutError = err;
          }

          if (putRes) {
            const putData = await parseJsonSafe<{
              id?: string;
              name?: string;
              size?: string | number;
              error?: { message?: string };
            }>(putRes);

            if (!putRes.ok || !putData?.id) {
              throw new Error(
                putData?.error?.message ||
                  "Gagal mengunggah berkas ke Google Drive."
              );
            }

            try {
              await fetch("/api/drive/upload/complete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fileId: putData.id }),
              });
            } catch {
              // Best-effort permission update; file is already uploaded.
            }

            finalDriveFileId = putData.id;
            finalDriveViewUrl = getDrivePreviewUrl(putData.id);
            finalFileName = putData.name || finalUploadName;
            finalFileSize = Number(putData.size ?? selectedFile.size);
          } else if (
            directPutError instanceof TypeError &&
            selectedFile.size <= VERCEL_SAFE_PROXY_UPLOAD_BYTES
          ) {
            const uploadForm = new FormData();
            uploadForm.append("file", selectedFile);
            if (fileName.trim()) {
              uploadForm.append("customFileName", fileName.trim());
            }

            const uploadRes = await fetch("/api/drive/upload", {
              method: "POST",
              body: uploadForm,
            });
            if (uploadRes.status === 413) {
              throw new Error(
                "Ukuran file melebihi batas unggahan server (4,5 MB)."
              );
            }

            const uploadData = await parseJsonSafe<
              Partial<DriveUploadResponse & { code?: string; error: string }>
            >(uploadRes);

            if (!uploadRes.ok || !uploadData?.driveFileId) {
              const isPermissionError =
                uploadData?.code === "DRIVE_PERMISSION_REQUIRED" ||
                uploadRes.status === 403 ||
                /insufficient[_ ]?permission/i.test(uploadData?.error ?? "");

              if (isPermissionError) {
                onRequireDrivePermission?.();
                throw new Error(DRIVE_PERMISSION_MESSAGE);
              }

              throw new Error(
                uploadData?.error || "Gagal mengunggah berkas ke Google Drive."
              );
            }

            finalDriveFileId = uploadData.driveFileId;
            finalDriveViewUrl = uploadData.driveViewUrl ?? null;
            finalFileName = uploadData.fileName ?? selectedFile.name;
            finalFileSize = uploadData.fileSize ?? selectedFile.size;
          } else {
            throw new Error(
              "Gagal mengunggah langsung ke Google Drive. Periksa koneksi internet Anda lalu coba lagi."
            );
          }
        }
      } else {
        if (driveInput.trim()) {
          const extracted = extractDriveFileId(driveInput);
          if (!extracted) {
            throw new Error(
              "Tautan atau File ID Google Drive tidak dikenali. Pastikan URL valid."
            );
          }
          finalDriveFileId = extracted;
          finalDriveViewUrl = getDrivePreviewUrl(extracted);
          finalFileSize = null;
        } else if (mode === "create") {
          finalDriveFileId = null;
          finalDriveViewUrl = null;
        }
      }

      setSubmitStepLabel("Menyimpan data arsip...");

      const payload: ArchiveFormPayload = {
        nip: nip.trim(),
        name: name.trim(),
        position: position.trim(),
        division: division.trim(),
        category: category.trim(),
        docNumber: docNumber.trim(),
        issueDate,
        expiryDate: isLifetime ? null : expiryDate || null,
        isLifetime,
        status,
        fileSource,
        driveFileId: finalDriveFileId,
        driveViewUrl: finalDriveViewUrl,
        fileName: finalFileName,
        fileSize: finalFileSize,
        notes: notes.trim() || null,
      };

      const endpoint =
        mode === "edit" && initialData
          ? `/api/archives/${initialData.id}`
          : "/api/archives";
      const method = mode === "edit" ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await parseJsonSafe<ArchiveWithEmployee & { error?: string }>(
        res
      );
      if (!res.ok || !data) {
        throw new Error(data?.error || "Gagal menyimpan data arsip.");
      }

      showToast(
        mode === "edit"
          ? "Data arsip berhasil diperbarui."
          : "Arsip kepegawaian baru berhasil ditambahkan.",
        "success"
      );
      onSuccess(data as ArchiveWithEmployee, mode);
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan.";
      setFormError(msg);
      showToast(msg, "error");
    } finally {
      setIsSubmitting(false);
      setSubmitStepLabel("");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidthClassName="max-w-2xl">
      {/* Modal Sheet Header */}
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-black/[0.06] bg-black/[0.02] px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.02]">
        <div className="min-w-0">
          <h3 className="text-sm font-bold tracking-tight text-neutral-900 dark:text-white">
            {mode === "edit"
              ? "Ubah Data Arsip Kepegawaian"
              : "Tambah Arsip Dokumen Baru"}
          </h3>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Metadata terhubung langsung ke Google Drive &amp; Database
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Tutup form arsip"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 transition hover:bg-black/10 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/20 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Form Body */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col overflow-hidden"
      >
        <div className="space-y-5 overflow-y-auto px-6 py-5">
          {formError && (
            <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          {/* Quick-Pick Pegawai Terdaftar */}
          {employees.length > 0 && (
            <div className="rounded-2xl border border-black/[0.06] bg-black/[0.025] p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                  <UserCheck className="h-4 w-4 text-[#0A84FF]" />
                  <span>Pilihan Data Pegawai</span>
                </div>
                <div className="relative sm:w-80">
                  <select
                    value={selectedEmployeeId}
                    onChange={(e) => handleEmployeeSelect(e.target.value)}
                    className="h-9 w-full appearance-none rounded-xl border border-black/10 bg-white/75 pl-3 pr-8 text-xs font-medium text-neutral-800 transition-colors focus:border-[#0A84FF] focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/30 dark:border-white/10 dark:bg-white/[0.07] dark:text-neutral-200 cursor-pointer"
                  >
                    <option value="NEW">
                      + Input Pegawai Baru / Isi Manual
                    </option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} — {emp.nip}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                </div>
              </div>
            </div>
          )}

          {/* Grid Pegawai 2x2 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="NIP / ID Pegawai"
              required
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              placeholder="Contoh: 199204152019031004"
              className="font-mono tabular-nums"
            />
            <Input
              label="Nama Lengkap Pegawai"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Budi Santoso, S.Pd."
            />
            <Input
              label="Jabatan"
              required
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="Contoh: Guru Bahasa Indonesia"
            />
            <div>
              <label
                htmlFor="division-select"
                className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
              >
                Unit Kerja / Divisi <span className="text-[#FF453A]">*</span>
              </label>
              <div className="relative">
                <select
                  id="division-select"
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  required
                  className={cn(
                    selectClassName,
                    !division && "text-neutral-400 dark:text-neutral-500"
                  )}
                >
                  <option value="" disabled>
                    Pilih Unit Kerja / Divisi
                  </option>
                  {EMPLOYEE_DIVISIONS.map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              </div>
            </div>
          </div>

          <hr className="border-black/[0.06] dark:border-white/[0.08]" />

          {/* Grid Kategori & No Dokumen */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="category-select"
                className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
              >
                Kategori Dokumen <span className="text-[#FF453A]">*</span>
              </label>
              <div className="relative">
                <select
                  id="category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  className={cn(
                    selectClassName,
                    !category && "text-neutral-400 dark:text-neutral-500"
                  )}
                >
                  <option value="" disabled>
                    Pilih Kategori Dokumen
                  </option>
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              </div>
            </div>

            <Input
              label="Nomor Dokumen"
              required
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              placeholder="Contoh: SK/SMPN7/2025/089"
              className="font-mono tabular-nums"
            />
          </div>

          {/* Grid Tanggal Terbit, Masa Berlaku + Seumur Hidup, Status */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              type="date"
              label="Tanggal Terbit"
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="tabular-nums"
            />

            <Input
              type="date"
              label="Masa Berlaku"
              value={isLifetime ? "" : expiryDate}
              disabled={isLifetime}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="tabular-nums"
              rightAction={
                <label className="inline-flex select-none items-center gap-1.5 text-xs font-semibold text-[#0A84FF] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isLifetime}
                    onChange={(e) => handleLifetimeToggle(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-neutral-300 text-[#0A84FF] focus:ring-[#0A84FF]"
                  />
                  Seumur Hidup
                </label>
              }
            />

            <div>
              <label
                htmlFor="status-select"
                className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
              >
                Status Arsip <span className="text-[#FF453A]">*</span>
              </label>
              <div className="relative">
                <select
                  id="status-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ArchiveStatus)}
                  required
                  className={selectClassName}
                >
                  {ARCHIVE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              </div>
            </div>
          </div>

          {/* Lampiran Berkas Digital */}
          <div>
            <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Lampiran Berkas Digital (PDF / JPG / PNG)
              </label>

              {/* macOS Segmented Pill Control */}
              <div className="inline-flex self-start rounded-full border border-black/[0.08] bg-black/[0.04] p-0.5 dark:border-white/10 dark:bg-white/[0.05]">
                <button
                  type="button"
                  onClick={() => setFileSource("LOCAL_UPLOAD")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer",
                    fileSource === "LOCAL_UPLOAD"
                      ? "bg-white text-[#0A84FF] shadow-xs dark:bg-white/15 dark:text-white"
                      : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                  )}
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  Upload File Lokal
                </button>
                <button
                  type="button"
                  onClick={() => setFileSource("GOOGLE_DRIVE")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer",
                    fileSource === "GOOGLE_DRIVE"
                      ? "bg-white text-[#0A84FF] shadow-xs dark:bg-white/15 dark:text-white"
                      : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                  )}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Link / ID Google Drive
                </button>
              </div>
            </div>

            {fileSource === "LOCAL_UPLOAD" ? (
              <div className="space-y-3">
                {!hasDrivePermission && (
                  <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-950 sm:flex-row sm:items-center dark:text-amber-100">
                    <div className="flex items-start gap-2.5">
                      <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <p className="leading-relaxed">
                        {DRIVE_PERMISSION_MESSAGE}
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={isActivatingDrive}
                      leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                      onClick={async () => {
                        setIsActivatingDrive(true);
                        try {
                          await requestGoogleDriveConsent();
                        } catch {
                          setIsActivatingDrive(false);
                        }
                      }}
                      className="shrink-0 self-start sm:self-center"
                    >
                      Aktifkan Izin Drive
                    </Button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
                      onChange={handleFilePicked}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-black/15 bg-black/[0.02] px-3 text-xs font-medium text-neutral-600 transition-colors hover:border-[#0A84FF]/60 hover:bg-[#0A84FF]/5 hover:text-[#0A84FF] dark:border-white/15 dark:bg-white/[0.02] dark:text-neutral-300 dark:hover:border-[#0A84FF]/60 dark:hover:text-[#0A84FF] cursor-pointer"
                    >
                      <UploadCloud className="h-4 w-4 shrink-0 text-[#0A84FF]" />
                      <span className="truncate">
                        {selectedFile
                          ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                          : "Pilih file dari perangkat untuk Drive..."}
                      </span>
                    </button>
                  </div>

                  <Input
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="Nama file (misal: SK_Budi.pdf)"
                    aria-label="Nama file arsip"
                  />
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Format: PDF, JPG, PNG, WEBP • Maks. 15 MB
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  value={driveInput}
                  onChange={(e) => setDriveInput(e.target.value)}
                  placeholder="Tempel link Google Drive atau File ID..."
                  aria-label="Tautan atau ID file Google Drive"
                />
                <Input
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  placeholder="Nama file (misal: SK_Budi.pdf)"
                  aria-label="Nama file arsip"
                />
              </div>
            )}

            {mode === "edit" && existingDriveViewUrl && !selectedFile && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#30D158]" />
                Berkas Google Drive saat ini sudah terhubung (
                {initialData?.fileName || existingDriveFileId}). Biarkan kosong jika tidak ingin mengganti berkas.
              </p>
            )}
          </div>

          {/* Catatan / Keterangan Tambahan */}
          <div>
            <label
              htmlFor="notes-textarea"
              className="mb-1.5 block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
            >
              Catatan / Keterangan Tambahan
            </label>
            <textarea
              id="notes-textarea"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tambahkan catatan lokasi fisik map, nomor rak arsip, atau keterangan verifikasi..."
              className="w-full rounded-xl border border-black/10 bg-black/[0.03] px-3.5 py-2.5 text-sm text-[#1D1D1F] placeholder:text-neutral-400 transition-all duration-150 focus:border-[#0A84FF] focus:bg-white/80 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/30 dark:border-white/10 dark:bg-white/[0.06] dark:text-[#F5F5F7] dark:placeholder:text-neutral-500 dark:focus:bg-white/[0.09]"
            />
          </div>
        </div>

        {/* Sheet Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-black/[0.06] bg-black/[0.02] px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.02]">
          <p className="text-xs font-medium text-[#0A84FF]">
            {submitStepLabel}
          </p>
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
            >
              {mode === "edit" ? "Simpan Perubahan" : "Simpan Dokumen"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
