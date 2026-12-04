"use client";

import React, { useMemo, useState } from "react";
import { signOut } from "next-auth/react";
import Image from "next/image";
import {
  FileSpreadsheet,
  Plus,
  Users,
  Folders,
  BadgeCheck,
  Hourglass,
  LogOut,
  Database,
  Trash2,
  Cloud,
  TrendingUp,
  MapPin,
  Globe,
  CloudOff,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LiquidBackground } from "@/components/ui/LiquidBackground";
import { Modal } from "@/components/ui/Modal";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useToast } from "@/components/ui/Toast";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { FilterBar } from "@/components/dashboard/FilterBar";
import { ArchiveTable } from "@/components/dashboard/ArchiveTable";
import { ArchivePreviewModal } from "@/components/dashboard/ArchivePreviewModal";
import { NotificationCenter } from "@/components/dashboard/NotificationCenter";
import {
  DrivePermissionModal,
  DRIVE_PERMISSION_MESSAGE,
  requestGoogleDriveConsent,
} from "@/components/dashboard/DrivePermissionModal";
import { ArchiveForm } from "@/components/forms/ArchiveForm";
import { canManageArchive, exportArchivesToExcel } from "@/lib/utils";
import {
  DOCUMENT_CATEGORIES,
  EMPLOYEE_DIVISIONS,
  type AdminNotificationItem,
  type ArchiveWithEmployee,
  type EmployeeDTO,
} from "@/types";

interface DashboardClientProps {
  initialArchives: ArchiveWithEmployee[];
  initialEmployees: EmployeeDTO[];
  dbWarning?: string | null;
  isAdmin: boolean;
  hasDrivePermission?: boolean;
  currentUserEmail: string | null;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export function DashboardClient({
  initialArchives,
  initialEmployees,
  dbWarning = null,
  isAdmin,
  hasDrivePermission = true,
  currentUserEmail,
  user,
}: DashboardClientProps) {
  const { showToast } = useToast();

  const [archives, setArchives] =
    useState<ArchiveWithEmployee[]>(initialArchives);
  const [employees, setEmployees] = useState<EmployeeDTO[]>(initialEmployees);

  const [search, setSearch] = useState("");
  const [division, setDivision] = useState("");
  const [category, setCategory] = useState("");

  // Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingArchive, setEditingArchive] =
    useState<ArchiveWithEmployee | null>(null);

  const [previewArchive, setPreviewArchive] =
    useState<ArchiveWithEmployee | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const [deletingArchive, setDeletingArchive] =
    useState<ArchiveWithEmployee | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notificationRefreshKey, setNotificationRefreshKey] = useState(0);

  const [drivePermissionActive, setDrivePermissionActive] =
    useState(hasDrivePermission);
  const [isDrivePermissionModalOpen, setIsDrivePermissionModalOpen] =
    useState(!hasDrivePermission);
  const [isActivatingDrive, setIsActivatingDrive] = useState(false);

  const handleActivateDrivePermission = async () => {
    setIsActivatingDrive(true);
    try {
      await requestGoogleDriveConsent();
    } catch {
      setIsActivatingDrive(false);
    }
  };

  const handleRequireDrivePermission = () => {
    setDrivePermissionActive(false);
    setIsDrivePermissionModalOpen(true);
  };

  // Dynamic Bento Stats
  const stats = useMemo(() => {
    const uniqueNips = new Set(archives.map((item) => item.employee.nip));
    const verifiedCount = archives.filter(
      (item) => item.status === "Terverifikasi"
    ).length;
    const pendingCount = archives.filter(
      (item) => item.status === "Menunggu Verifikasi"
    ).length;
    const expiredCount = archives.filter(
      (item) => item.status === "Kedaluwarsa"
    ).length;

    return {
      totalEmployees: uniqueNips.size,
      totalArchives: archives.length,
      verifiedCount,
      pendingCount,
      expiredCount,
      followUpCount: pendingCount + expiredCount,
    };
  }, [archives]);

  const filteredArchives = useMemo(() => {
    const query = search.trim().toLowerCase();
    return archives.filter((item) => {
      if (isAdmin && division && item.employee.division !== division) {
        return false;
      }
      if (category && item.category !== category) {
        return false;
      }
      if (query) {
        if (!isAdmin) {
          const matchesDoc = item.docNumber.toLowerCase().includes(query);
          const matchesCategory = item.category.toLowerCase().includes(query);
          const matchesFile = (item.fileName ?? "").toLowerCase().includes(query);
          return matchesDoc || matchesCategory || matchesFile;
        }
        const matchesName = item.employee.name.toLowerCase().includes(query);
        const matchesNip = item.employee.nip.toLowerCase().includes(query);
        const matchesDoc = item.docNumber.toLowerCase().includes(query);
        const matchesCategory = item.category.toLowerCase().includes(query);
        return matchesName || matchesNip || matchesDoc || matchesCategory;
      }
      return true;
    });
  }, [archives, isAdmin, search, division, category]);

  const handleResetFilters = () => {
    setSearch("");
    setDivision("");
    setCategory("");
  };

  const handleOpenCreate = () => {
    setFormMode("create");
    setEditingArchive(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (archive: ArchiveWithEmployee) => {
    if (
      !canManageArchive({
        isAdmin,
        currentUserEmail,
        createdByEmail: archive.createdByEmail,
      })
    ) {
      showToast(
        "Anda hanya dapat mengubah arsip yang Anda buat sendiri.",
        "error"
      );
      return;
    }
    setFormMode("edit");
    setEditingArchive(archive);
    setIsFormOpen(true);
  };

  const handleOpenPreview = (archive: ArchiveWithEmployee) => {
    setPreviewArchive(archive);
    setIsPreviewOpen(true);
  };

  const handleOpenDelete = (archive: ArchiveWithEmployee) => {
    if (
      !canManageArchive({
        isAdmin,
        currentUserEmail,
        createdByEmail: archive.createdByEmail,
      })
    ) {
      showToast(
        "Anda hanya dapat menghapus arsip yang Anda buat sendiri.",
        "error"
      );
      return;
    }
    setDeletingArchive(archive);
  };

  const handleFormSuccess = (
    saved: ArchiveWithEmployee,
    mode: "create" | "edit"
  ) => {
    if (mode === "create") {
      setArchives((prev) => [saved, ...prev]);
    } else {
      setArchives((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
    }

    setEmployees((prev) => {
      const exists = prev.some((emp) => emp.id === saved.employee.id);
      if (exists) {
        return prev.map((emp) =>
          emp.id === saved.employee.id ? saved.employee : emp
        );
      }
      return [...prev, saved.employee].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    });

    setNotificationRefreshKey((prev) => prev + 1);
  };

  const handleSelectNotification = (item: AdminNotificationItem) => {
    if (item.archiveId) {
      const matched = archives.find((arch) => arch.id === item.archiveId);
      if (matched) {
        handleOpenPreview(matched);
        return;
      }
    }

    setDivision("");
    setCategory("");
    setSearch(item.documentNumber || item.employeeName);
  };

  const handleConfirmDelete = async () => {
    if (!deletingArchive) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/archives/${deletingArchive.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menghapus data arsip.");
      }
      setArchives((prev) =>
        prev.filter((item) => item.id !== deletingArchive.id)
      );
      setNotificationRefreshKey((prev) => prev + 1);
      showToast("Data arsip berhasil dihapus.", "success");
      setDeletingArchive(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Gagal menghapus arsip.",
        "error"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportExcel = async () => {
    if (filteredArchives.length === 0) {
      showToast("Tidak ada data arsip untuk diekspor.", "info");
      return;
    }
    try {
      await exportArchivesToExcel(filteredArchives);
      showToast(
        `Berhasil mengekspor ${filteredArchives.length} data arsip ke file Excel (.xlsx).`,
        "success"
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Gagal mengekspor data arsip ke Excel.",
        "error"
      );
    }
  };

  const userInitial = (user.name || user.email || "S")
    .charAt(0)
    .toUpperCase();

  const userDisplayName =
    user.name?.trim() ||
    (user.email ? user.email.split("@")[0]?.trim() : "") ||
    "Pengguna";

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <LiquidBackground />

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Sticky macOS Liquid Glass Navigation Bar */}
        <header className="sticky top-0 z-40 w-full border-b border-black/[0.06] bg-white/70 backdrop-blur-2xl saturate-[190%] shadow-[inset_0_1px_1px_rgba(255,255,255,0.7)] dark:border-white/[0.09] dark:bg-[#121620]/70 dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
            {/* Left Section: Institutional Brand Lockup */}
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-black/10 bg-white/90 p-1 shadow-xs dark:border-white/15 dark:bg-white/[0.92]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-smpn7.png"
                  alt="Logo Resmi SMPN 7 Jakarta"
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="flex min-w-0 flex-col justify-center">
                <span className="truncate text-xs font-black uppercase leading-none tracking-tight text-neutral-900 sm:text-sm dark:text-white">
                  SMP NEGERI 7 JAKARTA
                </span>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-[12px] font-extrabold leading-none tracking-tight text-[#0A84FF] dark:text-blue-400">
                    ARSIPKU
                  </span>
                  <span className="text-[11px] leading-none text-neutral-400">
                    &bull;
                  </span>
                  <span className="truncate text-[11px] leading-none text-neutral-500 dark:text-neutral-400">
                    Arsip Kepegawaian &amp; Tata Usaha
                  </span>
                </div>
              </div>
            </div>

            {/* Right Section: Theme Switcher, Admin Bell, and User Profile */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <ThemeToggle />

              {/* Admin Notification Center (Hanya jika Admin) */}
              {isAdmin && (
                <NotificationCenter
                  refreshSignal={notificationRefreshKey}
                  onSelectNotification={handleSelectNotification}
                />
              )}

              {/* User Profile Chip */}
              <div className="flex h-9 items-center gap-2 rounded-full border border-black/10 bg-black/[0.03] pl-1 pr-1.5 dark:border-white/10 dark:bg-white/[0.05]">
                {user.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || "Pengguna"}
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-white/40"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-[11px] font-bold text-white shadow-inner">
                    {userInitial}
                  </div>
                )}
                <div className="hidden max-w-[140px] text-left leading-tight lg:block">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[11px] font-semibold text-neutral-900 dark:text-neutral-100">
                      {user.name || "Staf SMPN 7"}
                    </p>
                    {isAdmin && (
                      <span className="shrink-0 rounded-full bg-[#0A84FF]/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-[#0A84FF]">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[9px] text-neutral-500 dark:text-neutral-400">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  title="Keluar dari ARSIPKU"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-neutral-500 transition hover:bg-rose-500/15 hover:text-rose-600 dark:text-neutral-400 dark:hover:text-rose-400 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-7 px-4 py-8 sm:px-6 lg:px-8">
          {dbWarning && (
            <div className="liquid-glass flex items-start gap-3 rounded-2xl border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-semibold">Koneksi Database Belum Siap</p>
                <p className="mt-0.5 opacity-90">{dbWarning}</p>
              </div>
            </div>
          )}

          {!drivePermissionActive && (
            <div className="liquid-glass flex flex-col justify-between gap-3 rounded-2xl border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-950 sm:flex-row sm:items-center dark:text-amber-100">
              <div className="flex items-start gap-3">
                <CloudOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-semibold">Izin Google Drive Belum Aktif</p>
                  <p className="mt-0.5 opacity-90">{DRIVE_PERMISSION_MESSAGE}</p>
                </div>
              </div>
              <Button
                variant="primary"
                size="sm"
                isLoading={isActivatingDrive}
                leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                onClick={handleActivateDrivePermission}
                className="shrink-0 self-start sm:self-center"
              >
                Aktifkan Izin Drive
              </Button>
            </div>
          )}

          {/* Top Overview Bar */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#30D158]" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  {isAdmin ? "Pusat Data Pegawai" : "Arsip Pribadi Saya"}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl dark:text-white">
                {isAdmin
                  ? "Repositori Dokumen Digital"
                  : `Dokumen Kepegawaian ${userDisplayName}`}
              </h1>
            </div>

            {drivePermissionActive ? (
              <div className="liquid-glass flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200">
                <Cloud className="h-3.5 w-3.5 text-[#30D158]" />
                <span>Google Drive Cloud Sync Aktif</span>
                <span className="h-1 w-1 rounded-full bg-neutral-400" />
                <span className="font-semibold tabular-nums text-neutral-900 dark:text-white">
                  {archives.length} Dokumen
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsDrivePermissionModalOpen(true)}
                className="liquid-glass flex w-fit items-center gap-2 rounded-full border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-200 cursor-pointer"
              >
                <CloudOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>Izin Google Drive Belum Aktif</span>
              </button>
            )}
          </div>

          {/* Liquid Glass Bento Metric Cards */}
          {isAdmin ? (
            <section
              aria-label="Ringkasan Statistik Arsip"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <StatsCard
                title="Total Pegawai"
                value={stats.totalEmployees}
                subtitle="Data GTK & Tenaga Kependidikan"
                icon={<Users className="h-4 w-4" />}
                iconContainerClassName="bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400"
                microPill={
                  <>
                    <TrendingUp className="h-3 w-3" />
                    100% NIP
                  </>
                }
                microPillClassName="text-emerald-600 dark:text-emerald-400 border-emerald-500/20 bg-emerald-500/10"
              />
              <StatsCard
                title="Arsip Digital"
                value={stats.totalArchives}
                subtitle="Tersimpan di Google Drive SMPN 7"
                icon={<Folders className="h-4 w-4" />}
                iconContainerClassName="bg-purple-500/10 text-purple-600 border-purple-500/20 dark:text-purple-400"
                microPill={
                  <>
                    <Cloud className="h-3 w-3" />
                    Cloud Sync
                  </>
                }
                microPillClassName="text-purple-600 dark:text-purple-400 border-purple-500/20 bg-purple-500/10"
              />
              <StatsCard
                title="Terverifikasi"
                value={stats.verifiedCount}
                subtitle="Lulus verifikasi berkas resmi"
                icon={<BadgeCheck className="h-4 w-4" />}
                valueClassName="text-emerald-600 dark:text-emerald-400"
                iconContainerClassName="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
                microPill="Valid"
                microPillClassName="text-emerald-700 dark:text-emerald-300 border-emerald-500/20 bg-emerald-500/10"
              />
              <StatsCard
                title="Perlu Tindak Lanjut"
                value={stats.followUpCount}
                subtitle={`${stats.pendingCount} Menunggu, ${stats.expiredCount} Kedaluwarsa`}
                icon={<Hourglass className="h-4 w-4" />}
                valueClassName="text-amber-600 dark:text-amber-400"
                iconContainerClassName="bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400"
                microPill="Review"
                microPillClassName="text-amber-700 dark:text-amber-300 border-amber-500/20 bg-amber-500/10"
              />
            </section>
          ) : (
            <section
              aria-label="Ringkasan Statistik Arsip Saya"
              className="grid grid-cols-1 gap-4 sm:grid-cols-3"
            >
              <StatsCard
                title="Arsip Saya"
                value={stats.totalArchives}
                subtitle="Dokumen tersimpan milik akun Anda"
                icon={<Folders className="h-4 w-4" />}
                iconContainerClassName="bg-purple-500/10 text-purple-600 border-purple-500/20 dark:text-purple-400"
                microPill={
                  <>
                    <Cloud className="h-3 w-3" />
                    Cloud Sync
                  </>
                }
                microPillClassName="text-purple-600 dark:text-purple-400 border-purple-500/20 bg-purple-500/10"
              />
              <StatsCard
                title="Dokumen Terverifikasi"
                value={stats.verifiedCount}
                subtitle="Dokumen terverifikasi milik akun Anda"
                icon={<BadgeCheck className="h-4 w-4" />}
                valueClassName="text-emerald-600 dark:text-emerald-400"
                iconContainerClassName="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
                microPill="Valid"
                microPillClassName="text-emerald-700 dark:text-emerald-300 border-emerald-500/20 bg-emerald-500/10"
              />
              <StatsCard
                title="Perlu Tindak Lanjut"
                value={stats.followUpCount}
                subtitle={`${stats.pendingCount} Menunggu, ${stats.expiredCount} Kedaluwarsa`}
                icon={<Hourglass className="h-4 w-4" />}
                valueClassName="text-amber-600 dark:text-amber-400"
                iconContainerClassName="bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400"
                microPill="Review"
                microPillClassName="text-amber-700 dark:text-amber-300 border-amber-500/20 bg-amber-500/10"
              />
            </section>
          )}

          {/* macOS Finder Toolbar */}
          <section aria-label="Pencarian dan Filter Arsip">
            <FilterBar
              isAdmin={isAdmin}
              search={search}
              onSearchChange={setSearch}
              division={division}
              onDivisionChange={setDivision}
              category={category}
              onCategoryChange={setCategory}
              divisions={EMPLOYEE_DIVISIONS}
              categories={DOCUMENT_CATEGORIES}
              onResetFilters={handleResetFilters}
            />
          </section>

          {/* Relocated Action Bar (Between FilterBar and ArchiveTable) */}
          <section
            aria-label="Aksi Kelola dan Ekspor Arsip"
            className="flex flex-wrap items-center justify-between gap-3 px-1"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                Kelola &amp; Ekspor:
              </span>
              <span className="rounded-lg border border-black/[0.06] bg-black/[0.035] px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:border-white/[0.08] dark:bg-white/[0.05] dark:text-neutral-200">
                {isAdmin ? "Arsip Digital SMPN 7 Jakarta" : "Arsip Pribadi Saya"}
              </span>
              <span className="rounded-full bg-[#0A84FF]/10 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#0A84FF]">
                {filteredArchives.length} berkas aktif
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 text-xs font-semibold text-emerald-700 shadow-xs transition hover:bg-emerald-500/20 active:scale-95 dark:border-emerald-400/25 dark:text-emerald-300 cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Ekspor Excel</span>
              </button>

              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/25 bg-gradient-to-b from-[#0A84FF] to-[#0071E3] px-4 text-xs font-semibold text-white shadow-[0_2px_14px_rgba(10,132,255,0.4)] transition hover:brightness-110 active:scale-95 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Arsip</span>
              </button>
            </div>
          </section>

          {/* Liquid Glass Data Table */}
          <section aria-label="Tabel Arsip Kepegawaian">
            <ArchiveTable
              archives={filteredArchives}
              totalCount={archives.length}
              isAdmin={isAdmin}
              currentUserEmail={currentUserEmail}
              onPreview={handleOpenPreview}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
              onAddNew={handleOpenCreate}
              onResetFilters={handleResetFilters}
            />
          </section>
        </main>

        {/* Official Institutional Footer */}
        <footer className="mx-auto w-full max-w-7xl border-t border-black/[0.06] px-4 py-6 text-[11px] text-neutral-500 sm:px-6 lg:px-8 dark:border-white/[0.08] dark:text-neutral-400">
          <div className="flex flex-col items-center justify-between gap-3.5 lg:flex-row lg:items-center lg:gap-6">
            <p className="text-center leading-relaxed lg:text-left">
              &copy; 2026{" "}
              <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                ARSIPKU
              </span>{" "}
              &bull; Arsip Kepegawaian &amp; Tata Usaha SMPN 7 Jakarta. All rights reserved.
            </p>

            <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-3 sm:gap-y-1.5 lg:justify-end lg:text-right">
              <span className="inline-flex items-start justify-center gap-1.5 leading-relaxed sm:items-center lg:justify-end">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A84FF] sm:mt-0 dark:text-blue-400" />
                <span>
                  Jl. Balai Rakyat, Kel. Utan Kayu Utara, Kec. Matraman, Jakarta Timur, DKI Jakarta
                </span>
              </span>

              <span
                className="hidden text-neutral-300 sm:inline dark:text-neutral-600"
                aria-hidden="true"
              >
                &bull;
              </span>

              <a
                href="https://www.smpn7jakarta.sch.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white/60 px-2.5 py-1 font-medium text-neutral-700 backdrop-blur-md transition hover:border-[#0A84FF]/40 hover:text-[#0A84FF] dark:border-white/[0.1] dark:bg-white/[0.05] dark:text-neutral-200 dark:hover:border-blue-400/40 dark:hover:text-blue-400"
              >
                <Globe className="h-3.5 w-3.5 shrink-0 text-[#0A84FF] dark:text-blue-400" />
                <span>smpn7jakarta.sch.id</span>
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Modal Tambah / Edit Reusable */}
      <ArchiveForm
        mode={formMode}
        isOpen={isFormOpen}
        initialData={editingArchive}
        employees={employees}
        hasDrivePermission={drivePermissionActive}
        onRequireDrivePermission={handleRequireDrivePermission}
        onClose={() => setIsFormOpen(false)}
        onSuccess={handleFormSuccess}
      />

      {/* Modal Pratinjau & Detail Arsip (QuickLook) */}
      <ArchivePreviewModal
        archive={previewArchive}
        isOpen={isPreviewOpen}
        canManage={
          previewArchive
            ? canManageArchive({
                isAdmin,
                currentUserEmail,
                createdByEmail: previewArchive.createdByEmail,
              })
            : false
        }
        onClose={() => setIsPreviewOpen(false)}
        onEdit={(item) => handleOpenEdit(item)}
      />

      {/* Modal Konfirmasi Hapus */}
      <Modal
        isOpen={Boolean(deletingArchive)}
        onClose={() => !isDeleting && setDeletingArchive(null)}
        maxWidthClassName="max-w-md"
      >
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-500/25 bg-rose-500/15 text-[#FF453A]">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                Hapus Arsip Kepegawaian?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                Anda akan menghapus dokumen{" "}
                <span className="font-mono font-semibold text-neutral-900 dark:text-white">
                  {deletingArchive?.docNumber}
                </span>{" "}
                milik{" "}
                <span className="font-semibold text-neutral-900 dark:text-white">
                  {deletingArchive?.employee.name}
                </span>
                . Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletingArchive(null)}
              disabled={isDeleting}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isDeleting}
              onClick={handleConfirmDelete}
            >
              Ya, Hapus Arsip
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Aktifkan Izin Google Drive */}
      <DrivePermissionModal
        isOpen={isDrivePermissionModalOpen}
        onClose={() => setIsDrivePermissionModalOpen(false)}
      />
    </div>
  );
}
