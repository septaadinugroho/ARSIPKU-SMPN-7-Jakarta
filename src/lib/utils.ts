import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ArchiveWithEmployee } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatDateID(
  value: string | Date | null | undefined
): string {
  if (!value) return "-";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";

  const day = date.getUTCDate();
  const month = MONTHS_ID[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function formatRelativeTimeID(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "-";

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return "Baru saja";

  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Kemarin";
  if (diffDays < 7) return `${diffDays} hari lalu`;

  return formatDateID(date);
}

export function toDateInputValue(
  value: string | Date | null | undefined
): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function extractDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Format: https://drive.google.com/file/d/<ID>/view or /preview
  const filePathMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (filePathMatch?.[1]) return filePathMatch[1];

  // Format: https://drive.google.com/open?id=<ID> or ?id=<ID>
  const queryIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch?.[1]) return queryIdMatch[1];

  // Format: https://docs.google.com/.../d/<ID>/edit
  const docsMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (docsMatch?.[1]) return docsMatch[1];

  // Raw Google Drive file ID (biasanya >= 12 karakter alfanumerik, underscore, dash)
  if (/^[a-zA-Z0-9_-]{12,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function getDrivePreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function getDriveExternalUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

export function canManageArchive(params: {
  isAdmin: boolean;
  currentUserEmail?: string | null;
  createdByEmail?: string | null;
}): boolean {
  if (params.isAdmin) return true;
  if (!params.currentUserEmail || !params.createdByEmail) return false;
  return (
    params.currentUserEmail.trim().toLowerCase() ===
    params.createdByEmail.trim().toLowerCase()
  );
}

export async function exportArchivesToExcel(
  archives: ArchiveWithEmployee[]
): Promise<void> {
  const XLSX = await import("xlsx");

  const headers = [
    "No",
    "Nama Pegawai",
    "NIP",
    "Jabatan",
    "Divisi / Unit Kerja",
    "Kategori Dokumen",
    "Nomor Dokumen",
    "Tanggal Terbit",
    "Masa Berlaku",
    "Status Verifikasi",
    "Link Dokumen (Google Drive)",
  ];

  const rows: (string | number)[][] = archives.map((item, idx) => {
    const expiryLabel = item.isLifetime
      ? "Seumur Hidup"
      : formatDateID(item.expiryDate);

    const driveLink =
      item.driveViewUrl ||
      (item.driveFileId ? getDrivePreviewUrl(item.driveFileId) : "-");

    return [
      idx + 1,
      item.employee.name,
      String(item.employee.nip),
      item.employee.position,
      item.employee.division,
      item.category,
      item.docNumber,
      formatDateID(item.issueDate),
      expiryLabel,
      item.status,
      driveLink,
    ];
  });

  const worksheetData = [headers, ...rows];
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

  // Paksa kolom NIP (kolom ke-3 / index 2) bertipe string/teks agar 18 digit tidak menjadi scientific notation
  // dan tambahkan hyperlink klik pada kolom Link Dokumen (index 10) jika tersedia URL
  archives.forEach((item, idx) => {
    const rowIndex = idx + 1;
    const nipAddress = XLSX.utils.encode_cell({ r: rowIndex, c: 2 });
    worksheet[nipAddress] = {
      t: "s",
      v: String(item.employee.nip),
      z: "@",
    };

    const driveLink =
      item.driveViewUrl ||
      (item.driveFileId ? getDrivePreviewUrl(item.driveFileId) : "");
    if (driveLink) {
      const linkAddress = XLSX.utils.encode_cell({ r: rowIndex, c: 10 });
      if (worksheet[linkAddress]) {
        worksheet[linkAddress].l = { Target: driveLink };
      }
    }
  });

  // Auto-width kolom berdasarkan panjang header & isi terpanjang
  const colWidths = headers.map((header, colIdx) => {
    const maxDataLength = rows.reduce((maxLen, row) => {
      const cellValue = String(row[colIdx] ?? "");
      return Math.max(maxLen, cellValue.length);
    }, header.length);

    return {
      wch: Math.min(Math.max(maxDataLength + 3, 6), 65),
    };
  });
  worksheet["!cols"] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Arsip Pegawai");

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const fileName = `ARSIPKU_Pegawai_SMPN7_${yyyy}-${mm}-${dd}.xlsx`;

  XLSX.writeFile(workbook, fileName);
}
