import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions, isAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import type { ArchiveWithEmployee, EmployeeDTO } from "@/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }

  const currentUserEmail = session.user?.email ?? null;
  const normalizedEmail = currentUserEmail?.trim().toLowerCase() ?? "";
  const isAdmin = isAdminUser(currentUserEmail);

  let initialArchives: ArchiveWithEmployee[] = [];
  let initialEmployees: EmployeeDTO[] = [];
  let dbWarning: string | null = null;

  if (isAdmin || normalizedEmail) {
    try {
      const archiveWhere = isAdmin
        ? undefined
        : {
            createdByEmail: {
              equals: normalizedEmail,
              mode: "insensitive" as const,
            },
          };

      const employeeWhere = isAdmin
        ? undefined
        : {
            archives: {
              some: {
                createdByEmail: {
                  equals: normalizedEmail,
                  mode: "insensitive" as const,
                },
              },
            },
          };

      const [archivesRaw, employeesRaw] = await Promise.all([
        prisma.archive.findMany({
          where: archiveWhere,
          include: { employee: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.employee.findMany({
          where: employeeWhere,
          orderBy: { name: "asc" },
        }),
      ]);

      initialArchives = archivesRaw.map((item) => ({
        id: item.id,
        employeeId: item.employeeId,
        employee: {
          id: item.employee.id,
          nip: item.employee.nip,
          name: item.employee.name,
          position: item.employee.position,
          division: item.employee.division,
          createdAt: item.employee.createdAt.toISOString(),
        },
        category: item.category,
        docNumber: item.docNumber,
        issueDate: item.issueDate.toISOString(),
        expiryDate: item.expiryDate ? item.expiryDate.toISOString() : null,
        isLifetime: item.isLifetime,
        status: item.status,
        fileSource: item.fileSource,
        driveFileId: item.driveFileId,
        driveViewUrl: item.driveViewUrl,
        fileName: item.fileName,
        fileSize: item.fileSize,
        notes: item.notes,
        createdByEmail: item.createdByEmail,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      }));

      initialEmployees = employeesRaw.map((emp) => ({
        id: emp.id,
        nip: emp.nip,
        name: emp.name,
        position: emp.position,
        division: emp.division,
        createdAt: emp.createdAt.toISOString(),
      }));
    } catch (error) {
      console.error("Gagal memuat data awal dashboard:", error);
      dbWarning =
        "Database PostgreSQL belum terhubung atau schema belum di-push. Pastikan DATABASE_URL di .env sudah diisi lalu jalankan `npm run db:push`.";
    }
  }

  return (
    <DashboardClient
      initialArchives={initialArchives}
      initialEmployees={initialEmployees}
      dbWarning={dbWarning}
      isAdmin={isAdmin}
      hasDrivePermission={session.hasDrivePermission !== false}
      currentUserEmail={currentUserEmail}
      user={{
        name: session.user?.name,
        email: session.user?.email,
        image: session.user?.image,
      }}
    />
  );
}
