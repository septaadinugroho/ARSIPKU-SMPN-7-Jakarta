import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { getToken } from "next-auth/jwt";
import { authOptions } from "@/lib/auth";
import { DRIVE_PERMISSION_ERROR_MESSAGE } from "@/lib/drive-upload";
import {
  ensureDrivePublicPreviewPermission,
  getDrivePreviewUrl,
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

  if (!token?.accessToken) {
    return NextResponse.json(
      {
        code: "DRIVE_PERMISSION_REQUIRED",
        error: DRIVE_PERMISSION_ERROR_MESSAGE,
      },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      fileId?: unknown;
    } | null;

    const fileId =
      typeof body?.fileId === "string" ? body.fileId.trim() : "";
    if (!fileId) {
      return NextResponse.json(
        { error: "File ID Google Drive tidak valid." },
        { status: 400 }
      );
    }

    await ensureDrivePublicPreviewPermission({
      fileId,
      accessToken: token.accessToken,
      refreshToken: token.refreshToken,
    });

    return NextResponse.json({
      ok: true,
      driveFileId: fileId,
      driveViewUrl: getDrivePreviewUrl(fileId),
    });
  } catch (error) {
    console.error("Gagal menyelesaikan unggahan Google Drive:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memproses hasil unggahan Google Drive.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
