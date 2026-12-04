import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { FileSource } from "@prisma/client";
import { authOptions, isAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordActivityLog } from "@/lib/activity-log";
import { extractDriveFileId, getDrivePreviewUrl } from "@/lib/google-drive";
import { canManageArchive, isArchiveOwner } from "@/lib/utils";
import { ARCHIVE_STATUS_OPTIONS, type ArchiveFormPayload } from "@/types";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const existing = await prisma.archive.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Data arsip tidak ditemukan." },
        { status: 404 }
      );
    }

    const userEmail = session.user.email;
    const hasPermission = canManageArchive({
      isAdmin: isAdminUser(userEmail),
      currentUserEmail: userEmail,
      createdByEmail: existing.createdByEmail,
    });

    if (!hasPermission) {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Anda hanya dapat melihat detail arsip milik Anda sendiri.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ...existing,
      isOwner: isArchiveOwner(userEmail, existing.createdByEmail),
    });
  } catch (error) {
    console.error("Gagal mengambil detail arsip:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengambil detail arsip." },
      { status: 500 }
    );
  }
}

async function handleUpdateArchive(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const existing = await prisma.archive.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Data arsip tidak ditemukan." },
        { status: 404 }
      );
    }

    const userEmail = session.user?.email ?? null;
    const hasPermission = canManageArchive({
      isAdmin: isAdminUser(userEmail),
      currentUserEmail: userEmail,
      createdByEmail: existing.createdByEmail,
    });

    if (!hasPermission) {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Anda hanya dapat mengubah arsip yang Anda buat sendiri.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as Partial<ArchiveFormPayload>;

    const nip = body.nip?.trim();
    const name = body.name?.trim();
    const position = body.position?.trim();
    const division = body.division?.trim();
    const category = body.category?.trim();
    const docNumber = body.docNumber?.trim();
    const issueDateRaw = body.issueDate;
    const isLifetime = Boolean(body.isLifetime);
    const expiryDateRaw = body.expiryDate;
    const status = body.status ?? "Terverifikasi";

    if (
      !nip ||
      !name ||
      !position ||
      !division ||
      !category ||
      !docNumber ||
      !issueDateRaw
    ) {
      return NextResponse.json(
        { error: "Data pegawai, kategori, nomor dokumen, dan tanggal terbit wajib diisi." },
        { status: 400 }
      );
    }

    if (!ARCHIVE_STATUS_OPTIONS.includes(status)) {
      return NextResponse.json(
        { error: "Status arsip tidak valid." },
        { status: 400 }
      );
    }

    if (!isLifetime && !expiryDateRaw) {
      return NextResponse.json(
        { error: "Tanggal masa berlaku wajib diisi jika tidak memilih Seumur Hidup." },
        { status: 400 }
      );
    }

    const issueDate = new Date(issueDateRaw);
    const expiryDate =
      !isLifetime && expiryDateRaw ? new Date(expiryDateRaw) : null;

    if (Number.isNaN(issueDate.getTime())) {
      return NextResponse.json(
        { error: "Format tanggal terbit tidak valid." },
        { status: 400 }
      );
    }

    if (expiryDate && Number.isNaN(expiryDate.getTime())) {
      return NextResponse.json(
        { error: "Format tanggal masa berlaku tidak valid." },
        { status: 400 }
      );
    }

    const fileSource =
      body.fileSource === "GOOGLE_DRIVE"
        ? FileSource.GOOGLE_DRIVE
        : FileSource.LOCAL_UPLOAD;

    let driveFileId = body.driveFileId?.trim() || null;
    let driveViewUrl = body.driveViewUrl?.trim() || null;

    if (fileSource === FileSource.GOOGLE_DRIVE && (driveFileId || driveViewUrl)) {
      const resolvedId = extractDriveFileId(driveFileId || driveViewUrl || "");
      if (resolvedId) {
        driveFileId = resolvedId;
        driveViewUrl = getDrivePreviewUrl(resolvedId);
      }
    }

    const updatedArchive = await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.upsert({
        where: { nip },
        update: { name, position, division },
        create: { nip, name, position, division },
      });

      const updated = await tx.archive.update({
        where: { id },
        data: {
          employeeId: employee.id,
          category,
          docNumber,
          issueDate,
          expiryDate,
          isLifetime,
          status,
          fileSource,
          driveFileId,
          driveViewUrl,
          fileName: body.fileName?.trim() || null,
          fileSize:
            typeof body.fileSize === "number" && body.fileSize > 0
              ? body.fileSize
              : null,
          notes: body.notes?.trim() || null,
        },
        include: { employee: true },
      });

      return updated;
    });

    await recordActivityLog({
      action: "UPDATE",
      archiveId: updatedArchive.id,
      employeeName: name,
      documentCategory: category,
      documentNumber: docNumber,
      performedByEmail: (userEmail || existing.createdByEmail || "admin")
        .trim()
        .toLowerCase(),
    });

    return NextResponse.json({
      ...updatedArchive,
      isOwner: isArchiveOwner(userEmail, existing.createdByEmail),
    });
  } catch (error) {
    console.error("Gagal memperbarui data arsip:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui data arsip." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateArchive(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateArchive(request, context);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const existing = await prisma.archive.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Data arsip tidak ditemukan." },
        { status: 404 }
      );
    }

    const userEmail = session.user?.email ?? null;
    const hasPermission = canManageArchive({
      isAdmin: isAdminUser(userEmail),
      currentUserEmail: userEmail,
      createdByEmail: existing.createdByEmail,
    });

    if (!hasPermission) {
      return NextResponse.json(
        {
          error:
            "Akses ditolak: Anda hanya dapat menghapus arsip yang Anda buat sendiri.",
        },
        { status: 403 }
      );
    }

    await prisma.archive.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Gagal menghapus data arsip:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus data arsip." },
      { status: 500 }
    );
  }
}
