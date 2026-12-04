import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { getToken } from "next-auth/jwt";
import { authOptions } from "@/lib/auth";
import {
  isDriveInsufficientPermissionError,
  uploadFileStreamToDrive,
} from "@/lib/google-drive";

export const runtime = "nodejs";

const DRIVE_PERMISSION_ERROR_MESSAGE =
  "Izin Google Drive belum aktif. Klik tombol di bawah untuk mengaktifkan izin agar bisa mengunggah berkas";
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (
    !token?.accessToken ||
    session.error === "RefreshAccessTokenError" ||
    session.error === "MissingRefreshToken"
  ) {
    return NextResponse.json(
      {
        code: "DRIVE_PERMISSION_REQUIRED",
        error: DRIVE_PERMISSION_ERROR_MESSAGE,
      },
      { status: 401 }
    );
  }

  if (token.hasDrivePermission === false) {
    return NextResponse.json(
      {
        code: "DRIVE_PERMISSION_REQUIRED",
        error: DRIVE_PERMISSION_ERROR_MESSAGE,
      },
      { status: 403 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const customFileName = formData.get("customFileName");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File lampiran tidak ditemukan." },
        { status: 400 }
      );
    }

    if (file.size <= 0) {
      return NextResponse.json(
        { error: "File yang dipilih kosong." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file melebihi batas maksimal 15 MB." },
        { status: 400 }
      );
    }

    if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          error:
            "Format file tidak didukung. Gunakan berkas PDF, JPG, PNG, atau WEBP.",
        },
        { status: 400 }
      );
    }

    const uploaded = await uploadFileStreamToDrive({
      file,
      customFileName:
        typeof customFileName === "string" ? customFileName : undefined,
      accessToken: token.accessToken,
      refreshToken: token.refreshToken,
    });

    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    console.error("Gagal mengunggah file ke Google Drive:", error);
    if (isDriveInsufficientPermissionError(error)) {
      return NextResponse.json(
        {
          code: "DRIVE_PERMISSION_REQUIRED",
          error: DRIVE_PERMISSION_ERROR_MESSAGE,
        },
        { status: 403 }
      );
    }
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mengunggah berkas ke Google Drive.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
