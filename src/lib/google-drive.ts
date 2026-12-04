import { google } from "googleapis";
import { Readable } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import {
  extractDriveFileId,
  getDriveExternalUrl,
  getDrivePreviewUrl,
} from "@/lib/utils";
import type { DriveUploadResponse } from "@/types";

export { extractDriveFileId, getDriveExternalUrl, getDrivePreviewUrl };

interface GoogleApiErrorDetail {
  reason?: string;
  message?: string;
}

interface GoogleApiErrorShape {
  code?: number;
  status?: number;
  message?: string;
  errors?: GoogleApiErrorDetail[];
  response?: {
    status?: number;
    data?: {
      error?:
        | string
        | {
            code?: number;
            message?: string;
            status?: string;
            errors?: GoogleApiErrorDetail[];
            details?: GoogleApiErrorDetail[];
          };
      error_description?: string;
    };
  };
}

const PERMISSION_SIGNALS = [
  "insufficient_permission",
  "insufficientpermissions",
  "insufficient permission",
  "access_token_scope_insufficient",
  "insufficient authentication scopes",
];

function containsPermissionSignal(text?: string | null): boolean {
  if (!text) return false;
  const normalized = text.toLowerCase();
  return PERMISSION_SIGNALS.some((signal) => normalized.includes(signal));
}

export function isDriveInsufficientPermissionError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return typeof error === "string" ? containsPermissionSignal(error) : false;
  }

  const err = error as GoogleApiErrorShape;
  const messages: string[] = [];
  const reasons: string[] = [];

  if (typeof err.message === "string") {
    messages.push(err.message);
  }

  if (Array.isArray(err.errors)) {
    for (const item of err.errors) {
      if (typeof item?.reason === "string") reasons.push(item.reason);
      if (typeof item?.message === "string") messages.push(item.message);
    }
  }

  const data = err.response?.data;
  if (typeof data?.error_description === "string") {
    messages.push(data.error_description);
  }

  if (typeof data?.error === "string") {
    messages.push(data.error);
  } else if (data?.error && typeof data.error === "object") {
    if (typeof data.error.message === "string") messages.push(data.error.message);
    if (typeof data.error.status === "string") reasons.push(data.error.status);

    if (Array.isArray(data.error.errors)) {
      for (const item of data.error.errors) {
        if (typeof item?.reason === "string") reasons.push(item.reason);
        if (typeof item?.message === "string") messages.push(item.message);
      }
    }

    if (Array.isArray(data.error.details)) {
      for (const item of data.error.details) {
        if (typeof item?.reason === "string") reasons.push(item.reason);
        if (typeof item?.message === "string") messages.push(item.message);
      }
    }
  }

  if (
    reasons.some((reason) => containsPermissionSignal(reason)) ||
    messages.some((msg) => containsPermissionSignal(msg))
  ) {
    return true;
  }

  const httpStatus =
    err.response?.status ??
    err.status ??
    err.code ??
    (typeof data?.error === "object" ? data.error.code : undefined);

  if (httpStatus === 403) {
    const combined = [...reasons, ...messages].join(" ").toLowerCase();
    return (
      combined.includes("scope") ||
      combined.includes("permission") ||
      combined.includes("insufficient")
    );
  }

  return false;
}

interface UploadToDriveParams {
  file: File;
  customFileName?: string;
  accessToken: string;
  refreshToken?: string;
}

export async function uploadFileStreamToDrive({
  file,
  customFileName,
  accessToken,
  refreshToken,
}: UploadToDriveParams): Promise<DriveUploadResponse> {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  const drive = google.drive({ version: "v3", auth: oauth2Client });
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim();
  const finalFileName = customFileName?.trim() || file.name;

  const webStream = file.stream() as unknown as NodeWebReadableStream;
  const nodeStream = Readable.fromWeb(webStream);

  const response = await drive.files.create({
    requestBody: {
      name: finalFileName,
      parents: folderId ? [folderId] : undefined,
    },
    media: {
      mimeType: file.type || "application/octet-stream",
      body: nodeStream,
    },
    fields: "id, name, size, webViewLink",
    supportsAllDrives: true,
  });

  const createdId = response.data.id;
  if (!createdId) {
    throw new Error("Google Drive tidak mengembalikan File ID.");
  }

  if (process.env.GOOGLE_DRIVE_PUBLIC_PREVIEW === "true") {
    try {
      await drive.permissions.create({
        fileId: createdId,
        requestBody: {
          role: "reader",
          type: "anyone",
        },
        supportsAllDrives: true,
      });
    } catch (permError) {
      console.warn(
        "Gagal mengatur izin publik preview Drive (file tetap berhasil diunggah):",
        permError
      );
    }
  }

  return {
    driveFileId: createdId,
    driveViewUrl: getDrivePreviewUrl(createdId),
    fileName: response.data.name || finalFileName,
    fileSize: Number(response.data.size ?? file.size),
  };
}
