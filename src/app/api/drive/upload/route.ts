import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { getToken } from "next-auth/jwt";
import { authOptions } from "@/lib/auth";
import { uploadFileStreamToDrive } from "@/lib/google-drive";

export const runtime = "nodejs";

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

  if (!session || !token?.accessToken) {
    return NextResponse.json(
      {
        error:
          "Token Google Drive tidak ditemukan di sesi Anda. Silakan keluar lalu login kembali dengan akun Google.",
      },
      { status: 401 }
    );
  }

  if (session.error === "RefreshAccessTokenError") {
    return NextResponse.json(
      {
        error:
          "Izin akses Google Drive kedaluwarsa. Silakan keluar lalu login kembali dengan Google.",
      },
      { status: 401 }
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
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mengunggah berkas ke Google Drive.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
