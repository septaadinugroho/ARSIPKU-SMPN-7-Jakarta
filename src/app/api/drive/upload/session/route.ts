import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { getToken } from "next-auth/jwt";
import { authOptions } from "@/lib/auth";
import {
  DRIVE_PERMISSION_ERROR_MESSAGE,
  resolveUploadMimeType,
  validateDriveUploadMeta,
} from "@/lib/drive-upload";
import {
  createDriveResumableUploadSession,
  isDriveInsufficientPermissionError,
} from "@/lib/google-drive";

export const runtime = "nodejs";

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
    const body = (await request.json().catch(() => null)) as {
      fileName?: unknown;
      fileSize?: unknown;
      mimeType?: unknown;
    } | null;

    const trimmedFileName =
      typeof body?.fileName === "string" ? body.fileName.trim() : "";
    if (!trimmedFileName) {
      return NextResponse.json(
        { error: "Nama file tidak ditemukan." },
        { status: 400 }
      );
    }

    const fileSize = Number(body?.fileSize);
    const mimeType = resolveUploadMimeType(
      trimmedFileName,
      typeof body?.mimeType === "string" ? body.mimeType : null
    );

    const validationError = validateDriveUploadMeta({
      fileName: trimmedFileName,
      fileSize,
      mimeType,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const origin =
      request.headers.get("origin") || new URL(request.url).origin;

    const { uploadUrl } = await createDriveResumableUploadSession({
      fileName: trimmedFileName,
      mimeType,
      fileSize,
      accessToken: token.accessToken,
      origin,
    });

    return NextResponse.json({
      uploadUrl,
      fileName: trimmedFileName,
      mimeType,
    });
  } catch (error) {
    console.error("Gagal membuat sesi upload Google Drive:", error);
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
        : "Gagal menyiapkan sesi unggah ke Google Drive.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
