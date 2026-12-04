export type ArchiveStatus =
  | "Terverifikasi"
  | "Menunggu Verifikasi"
  | "Kedaluwarsa";

export type FileSourceType = "LOCAL_UPLOAD" | "GOOGLE_DRIVE";

export interface EmployeeDTO {
  id: string;
  nip: string;
  name: string;
  position: string;
  division: string;
  createdAt: string;
}

export interface ArchiveWithEmployee {
  id: string;
  employeeId: string;
  employee: EmployeeDTO;
  category: string;
  docNumber: string;
  issueDate: string;
  expiryDate: string | null;
  isLifetime: boolean;
  status: ArchiveStatus | string;
  fileSource: FileSourceType;
  driveFileId: string | null;
  driveViewUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  notes: string | null;
  createdByEmail: string | null;
  isOwner?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ArchiveFormPayload {
  nip: string;
  name: string;
  position: string;
  division: string;
  category: string;
  docNumber: string;
  issueDate: string;
  expiryDate: string | null;
  isLifetime: boolean;
  status: ArchiveStatus;
  fileSource: FileSourceType;
  driveFileId: string | null;
  driveViewUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  notes: string | null;
}

export interface DashboardStats {
  totalEmployees: number;
  totalArchives: number;
  verifiedCount: number;
  followUpCount: number;
}

export interface DriveUploadResponse {
  driveFileId: string;
  driveViewUrl: string;
  fileName: string;
  fileSize: number;
}

export const ARCHIVE_STATUS_OPTIONS: ArchiveStatus[] = [
  "Terverifikasi",
  "Menunggu Verifikasi",
  "Kedaluwarsa",
];

export const EMPLOYEE_DIVISIONS = [
  "Kepala Sekolah",
  "Kepala Tata Usaha",
  "Tata Usaha",
  "Caraka",
  "Guru",
] as const;

export type EmployeeDivision = (typeof EMPLOYEE_DIVISIONS)[number];

export const DEFAULT_DIVISIONS: readonly string[] = EMPLOYEE_DIVISIONS;

export const DOCUMENT_CATEGORIES = [
  "SK Pengangkatan",
  "SK Kenaikan Pangkat",
  "Kontrak Kerja / PKWT",
  "Ijazah & Sertifikat",
  "Dokumen Identitas / KTP & NPWP",
  "Penilaian Kinerja / SKP",
  "Surat Tugas / Mutasi",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DEFAULT_CATEGORIES: readonly string[] = DOCUMENT_CATEGORIES;


export type NotificationType = "UPLOAD" | "UPDATE" | "EXPIRING";

export interface AdminNotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  archiveId: string;
  employeeName: string;
  documentCategory: string;
  documentNumber: string | null;
  performedByEmail: string | null;
  daysRemaining: number | null;
}

export interface NotificationsResponse {
  notifications: AdminNotificationItem[];
  counts: {
    total: number;
    expiring: number;
    activities: number;
  };
}
