import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, isAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRecentActivityLogs } from "@/lib/activity-log";
import { formatDateID } from "@/lib/utils";
import type { AdminNotificationItem, NotificationsResponse } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isAdminUser(session.user.email)) {
    return NextResponse.json(
      { error: "Akses ditolak: Endpoint ini khusus Admin Utama." },
      { status: 403 }
    );
  }

  try {
    const now = new Date();
    const startOfTodayUTC = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        0,
        0,
        0,
        0
      )
    );
    const endOf30DaysUTC = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 30,
        23,
        59,
        59,
        999
      )
    );

    const expiringArchives = await prisma.archive.findMany({
      where: {
        isLifetime: false,
        expiryDate: {
          not: null,
          gte: startOfTodayUTC,
          lte: endOf30DaysUTC,
        },
      },
      include: { employee: true },
      orderBy: { expiryDate: "asc" },
    });

    const activityLogs = await getRecentActivityLogs(15);

    const expiringNotifications: AdminNotificationItem[] = [];
    for (const item of expiringArchives) {
      if (!item.expiryDate) continue;

      const expiryStartUTC = Date.UTC(
        item.expiryDate.getUTCFullYear(),
        item.expiryDate.getUTCMonth(),
        item.expiryDate.getUTCDate()
      );
      const daysRemaining = Math.max(
        0,
        Math.round((expiryStartUTC - startOfTodayUTC.getTime()) / 86_400_000)
      );
      const formattedExpiry = formatDateID(item.expiryDate);
      const message = `${item.employee.name} - ${item.category} akan kedaluwarsa dalam ${daysRemaining} hari (${formattedExpiry})`;

      expiringNotifications.push({
        id: `expiring-${item.id}-${item.expiryDate.toISOString().slice(0, 10)}`,
        type: "EXPIRING",
        title: "Peringatan Kedaluwarsa",
        message,
        timestamp: item.expiryDate.toISOString(),
        archiveId: item.id,
        employeeName: item.employee.name,
        documentCategory: item.category,
        documentNumber: item.docNumber,
        performedByEmail: null,
        daysRemaining,
      });
    }

    const activityNotifications: AdminNotificationItem[] = activityLogs.map(
      (log) => {
        const isUpload = log.action === "UPLOAD";
        const docLabel = log.documentNumber
          ? ` - ${log.documentNumber}`
          : "";
        const message = isUpload
          ? `${log.employeeName} mengunggah dokumen baru: ${log.documentCategory}${docLabel}`
          : `Dokumen ${
              log.documentNumber || log.documentCategory
            } milik ${log.employeeName} telah diperbarui`;

        return {
          id: `log-${log.id}`,
          type: isUpload ? "UPLOAD" : "UPDATE",
          title: isUpload ? "Dokumen Diunggah" : "Data Diperbarui",
          message,
          timestamp: log.createdAt.toISOString(),
          archiveId: log.archiveId,
          employeeName: log.employeeName,
          documentCategory: log.documentCategory,
          documentNumber: log.documentNumber,
          performedByEmail: log.performedByEmail,
          daysRemaining: null,
        };
      }
    );

    const notifications = [...expiringNotifications, ...activityNotifications];
    const responseBody: NotificationsResponse = {
      notifications,
      counts: {
        total: notifications.length,
        expiring: expiringNotifications.length,
        activities: activityNotifications.length,
      },
    };

    return NextResponse.json(responseBody);
  } catch (error) {
    console.error("Gagal mengambil notifikasi admin:", error);
    return NextResponse.json(
      { error: "Gagal memuat notifikasi admin dari database." },
      { status: 500 }
    );
  }
}
