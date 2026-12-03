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
