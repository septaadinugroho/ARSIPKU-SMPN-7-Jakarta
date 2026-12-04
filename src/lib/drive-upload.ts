export const MAX_DRIVE_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
export const VERCEL_SAFE_PROXY_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

export const ALLOWED_DRIVE_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const DRIVE_PERMISSION_ERROR_MESSAGE =
  "Izin Google Drive belum aktif. Klik tombol di bawah untuk mengaktifkan izin agar bisa mengunggah berkas";

const EXTENSION_TO_MIME_TYPE: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export function resolveUploadMimeType(
  fileName: string,
  mimeType?: string | null
): string {
  const normalizedMime = mimeType?.trim().toLowerCase();
  if (normalizedMime) {
    return normalizedMime;
  }

  const ext = fileName.trim().toLowerCase().split(".").pop();
  if (ext && EXTENSION_TO_MIME_TYPE[ext]) {
    return EXTENSION_TO_MIME_TYPE[ext];
  }

  return "application/octet-stream";
}

export function validateDriveUploadMeta({
  fileName,
  fileSize,
  mimeType,
}: {
  fileName: string;
  fileSize: number;
  mimeType?: string | null;
}): string | null {
  if (!Number.isFinite(fileSize) || fileSize <= 0) {
    return "File yang dipilih kosong.";
  }

  if (fileSize > MAX_DRIVE_UPLOAD_BYTES) {
    return "Ukuran file melebihi batas maksimal 15 MB.";
  }

  const resolvedMime = resolveUploadMimeType(fileName, mimeType);
  if (!ALLOWED_DRIVE_MIME_TYPES.has(resolvedMime)) {
    return "Format file tidak didukung. Gunakan berkas PDF, JPG, PNG, atau WEBP.";
  }

  return null;
}
