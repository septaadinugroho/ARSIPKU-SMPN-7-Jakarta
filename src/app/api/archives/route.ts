import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { FileSource, type Prisma } from "@prisma/client";
import { authOptions, isAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordActivityLog } from "@/lib/activity-log";
import { extractDriveFileId, getDrivePreviewUrl } from "@/lib/google-drive";
import { ARCHIVE_STATUS_OPTIONS, type ArchiveFormPayload } from "@/types";

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userEmail = session.user.email.trim().toLowerCase();
  const isAdmin = isAdminUser(userEmail);

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() ?? "";
    const division = searchParams.get("division")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";

    const where: Prisma.ArchiveWhereInput = {};

    if (!isAdmin) {
      where.createdByEmail = {
        equals: userEmail,
        mode: "insensitive",
      };
    }

    if (category && category !== "ALL") {
      where.category = category;
    }

    if (isAdmin && division && division !== "ALL") {
      where.employee = { division };
    }

    if (search) {
      where.OR = isAdmin
        ? [
            { docNumber: { contains: search, mode: "insensitive" } },
            { employee: { name: { contains: search, mode: "insensitive" } } },
            { employee: { nip: { contains: search, mode: "insensitive" } } },
            { category: { contains: search, mode: "insensitive" } },
          ]
        : [
            { docNumber: { contains: search, mode: "insensitive" } },
            { category: { contains: search, mode: "insensitive" } },
            { fileName: { contains: search, mode: "insensitive" } },
          ];
    }

    const archives = await prisma.archive.findMany({
      where,
      include: { employee: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(archives);
  } catch (error) {
    console.error("Gagal mengambil daftar arsip:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar arsip dari database." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const createdByEmail = session.user.email.trim().toLowerCase();

  try {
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

    const createdArchive = await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.upsert({
        where: { nip },
        update: { name, position, division },
        create: { nip, name, position, division },
      });

      const created = await tx.archive.create({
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
          createdByEmail,
        },
        include: { employee: true },
      });

      return created;
    });

    await recordActivityLog({
      action: "UPLOAD",
      archiveId: createdArchive.id,
      employeeName: name,
      documentCategory: category,
      documentNumber: docNumber,
      performedByEmail: createdByEmail,
    });

    return NextResponse.json(createdArchive, { status: 201 });
  } catch (error) {
    console.error("Gagal menyimpan arsip baru:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan data arsip ke database." },
      { status: 500 }
    );
  }
}
