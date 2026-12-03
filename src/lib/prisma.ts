import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const createPrismaClient = () =>
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

const cachedPrisma = globalForPrisma.prisma;
const hasActivityLogDelegate =
  cachedPrisma != null &&
  "activityLog" in (cachedPrisma as unknown as Record<string, unknown>);

export const prisma =
  cachedPrisma && hasActivityLogDelegate ? cachedPrisma : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
