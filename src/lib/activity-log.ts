import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

export interface ActivityLogRecord {
  id: string;
  action: "UPLOAD" | "UPDATE" | string;
  archiveId: string;
  employeeName: string;
  documentCategory: string;
  documentNumber: string | null;
  performedByEmail: string;
  createdAt: Date;
}

export interface RecordActivityLogInput {
  action: "UPLOAD" | "UPDATE";
  archiveId: string;
  employeeName: string;
  documentCategory: string;
  documentNumber?: string | null;
  performedByEmail: string;
}

interface ActivityLogDelegate {
  create: (args: {
    data: {
      action: string;
      archiveId: string;
      employeeName: string;
      documentCategory: string;
      documentNumber: string | null;
      performedByEmail: string;
    };
  }) => Promise<unknown>;
  findMany: (args: {
    orderBy: { createdAt: "desc" };
    take: number;
  }) => Promise<ActivityLogRecord[]>;
}

let tableEnsuredPromise: Promise<void> | null = null;

function getActivityLogDelegate(): ActivityLogDelegate | undefined {
  const client = prisma as unknown as { activityLog?: ActivityLogDelegate };
  if (
    client.activityLog &&
    typeof client.activityLog.create === "function" &&
    typeof client.activityLog.findMany === "function"
  ) {
    return client.activityLog;
  }
  return undefined;
}

/**
 * Memastikan tabel ActivityLog tersedia di PostgreSQL meskipun
 * prisma db push / prisma generate belum dijalankan ulang.
 */
async function ensureActivityLogTable(): Promise<void> {
  if (!tableEnsuredPromise) {
    tableEnsuredPromise = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "ActivityLog" (
          "id" TEXT NOT NULL,
          "action" TEXT NOT NULL,
          "archiveId" TEXT NOT NULL,
          "employeeName" TEXT NOT NULL,
          "documentCategory" TEXT NOT NULL,
          "documentNumber" TEXT,
          "performedByEmail" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
        )
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt")
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "ActivityLog_archiveId_idx" ON "ActivityLog"("archiveId")
      `);
    })().catch((error) => {
      tableEnsuredPromise = null;
      throw error;
    });
  }

  return tableEnsuredPromise;
}

/**
 * Mencatat log aktivitas unggah atau pembaruan arsip untuk Notification Center Admin.
 */
export async function recordActivityLog(
  input: RecordActivityLogInput
): Promise<void> {
  const payload = {
    action: input.action,
    archiveId: input.archiveId,
    employeeName: input.employeeName,
    documentCategory: input.documentCategory,
    documentNumber: input.documentNumber?.trim() || null,
    performedByEmail: input.performedByEmail.trim().toLowerCase() || "system",
  };

  const delegate = getActivityLogDelegate();

  try {
    if (delegate) {
      try {
        await delegate.create({ data: payload });
        return;
      } catch {
        await ensureActivityLogTable();
        await delegate.create({ data: payload });
        return;
      }
    }

    await ensureActivityLogTable();
    const id = randomUUID();
    await prisma.$executeRaw`
      INSERT INTO "ActivityLog" (
        "id",
        "action",
        "archiveId",
        "employeeName",
        "documentCategory",
        "documentNumber",
        "performedByEmail",
        "createdAt"
      ) VALUES (
        ${id},
        ${payload.action},
        ${payload.archiveId},
        ${payload.employeeName},
        ${payload.documentCategory},
        ${payload.documentNumber},
        ${payload.performedByEmail},
        NOW()
      )
    `;
  } catch (error) {
    console.warn("Gagal mencatat ActivityLog:", error);
  }
}

/**
 * Mengambil riwayat aktivitas arsip terbaru dengan fallback SQL terparameter.
 */
export async function getRecentActivityLogs(
  limit = 15
): Promise<ActivityLogRecord[]> {
  const safeLimit = Math.max(1, Math.min(Math.floor(limit), 100));
  const delegate = getActivityLogDelegate();

  try {
    if (delegate) {
      return await delegate.findMany({
        orderBy: { createdAt: "desc" },
        take: safeLimit,
      });
    }

    await ensureActivityLogTable();
    const rows = await prisma.$queryRaw<ActivityLogRecord[]>`
      SELECT
        "id",
        "action",
        "archiveId",
        "employeeName",
        "documentCategory",
        "documentNumber",
        "performedByEmail",
        "createdAt"
      FROM "ActivityLog"
      ORDER BY "createdAt" DESC
      LIMIT ${safeLimit}
    `;

    return rows.map((row) => ({
      ...row,
      createdAt:
        row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
    }));
  } catch (error) {
    console.warn("ActivityLog belum tersedia:", error);
    return [];
  }
}
