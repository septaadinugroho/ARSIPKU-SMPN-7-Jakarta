"use client";

import React, { useState } from "react";
import { signIn } from "next-auth/react";
import { CloudOff, ShieldCheck, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export const DRIVE_PERMISSION_MESSAGE =
  "Izin Google Drive belum aktif. Klik tombol di bawah untuk mengaktifkan izin agar bisa mengunggah berkas";

export async function requestGoogleDriveConsent(callbackUrl?: string) {
  const targetUrl =
    callbackUrl ??
    (typeof window !== "undefined" ? window.location.pathname || "/" : "/");

  await signIn(
    "google",
    { callbackUrl: targetUrl },
    {
      prompt: "consent",
      access_type: "offline",
      scope:
        "openid email profile https://www.googleapis.com/auth/drive.file",
    }
  );
}

interface DrivePermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DrivePermissionModal({
  isOpen,
  onClose,
}: DrivePermissionModalProps) {
  const [isActivating, setIsActivating] = useState(false);

  const handleActivate = async () => {
    setIsActivating(true);
    try {
      await requestGoogleDriveConsent();
    } catch {
      setIsActivating(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isActivating && onClose()}
      maxWidthClassName="max-w-md"
      zIndexClassName="z-[60]"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-500/25 bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <CloudOff className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                Izin Google Drive Belum Aktif
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                {DRIVE_PERMISSION_MESSAGE}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isActivating}
            aria-label="Tutup pemberitahuan izin Google Drive"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-neutral-500 transition hover:bg-black/10 disabled:opacity-50 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/20 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
          Saat halaman Google muncul, silakan centang kotak izin{" "}
          <span className="font-semibold">Google Drive</span> lalu klik{" "}
          <span className="font-semibold">Lanjutkan</span> agar berkas arsip
          dapat diunggah otomatis.
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isActivating}
          >
            Nanti Saja
          </Button>
          <Button
            variant="primary"
            size="sm"
            isLoading={isActivating}
            leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
            onClick={handleActivate}
          >
            Aktifkan Izin Drive
          </Button>
        </div>
      </div>
    </Modal>
  );
}
