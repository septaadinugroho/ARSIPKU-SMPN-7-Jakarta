import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, isAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userEmail = session.user.email.trim().toLowerCase();
  const isAdmin = isAdminUser(userEmail);

  try {
    const employees = await prisma.employee.findMany({
      where: isAdmin
        ? undefined
        : {
            archives: {
              some: {
                createdByEmail: {
                  equals: userEmail,
                  mode: "insensitive",
                },
              },
            },
          },
      orderBy: { name: "asc" },
    });
    return NextResponse.json(employees);
  } catch (error) {
    console.error("Gagal mengambil data pegawai:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar pegawai dari database." },
      { status: 500 }
    );
  }
}
