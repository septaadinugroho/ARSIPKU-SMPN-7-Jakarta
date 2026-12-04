import type { NextAuthOptions } from "next-auth";
import type { JWT } from "next-auth/jwt";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";

export const GOOGLE_DRIVE_SCOPE =
  "https://www.googleapis.com/auth/drive.file";

export function hasGoogleDriveScope(scope?: string | null): boolean {
  if (!scope) return false;
  const scopes = scope
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return (
    scopes.includes(GOOGLE_DRIVE_SCOPE) ||
    scopes.includes("https://www.googleapis.com/auth/drive")
  );
}

export function isAdminUser(email?: string | null): boolean {
  if (!email) return false;
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return false;

  const rawAdmins = process.env.ADMIN_EMAILS ?? "";
  const adminList = rawAdmins
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return adminList.includes(normalizedEmail);
}

async function refreshGoogleAccessToken(token: JWT): Promise<JWT> {
  try {
    if (!token.refreshToken) {
      return { ...token, error: "MissingRefreshToken" };
    }

    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      grant_type: "refresh_token",
      refresh_token: token.refreshToken,
    });

    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const refreshed = await response.json();

    if (!response.ok) {
      throw new Error(refreshed.error_description || "Refresh token failed");
    }

    const nextScope =
      typeof refreshed.scope === "string" ? refreshed.scope : token.scope;

    return {
      ...token,
      accessToken: refreshed.access_token,
      accessTokenExpires: Date.now() + Number(refreshed.expires_in ?? 3600) * 1000,
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      scope: nextScope,
      hasDrivePermission:
        typeof refreshed.scope === "string"
          ? hasGoogleDriveScope(refreshed.scope)
          : token.hasDrivePermission,
      error: undefined,
    };
  } catch (error) {
    console.error("Gagal memperbarui Google access token:", error);
    return {
      ...token,
      error: "RefreshAccessTokenError",
    };
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      authorization: {
        params: {
          scope:
            "openid email profile https://www.googleapis.com/auth/drive.file",
          access_type: "offline",
          prompt: "consent",
          response_type: "code",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 60, // 30 menit
    updateAge: 5 * 60, // 5 menit
  },
  jwt: {
    maxAge: 30 * 60, // 30 menit
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user }) {
      if (!user.email) {
        return false;
      }

      try {
        await prisma.user.upsert({
          where: { email: user.email },
          update: {
            name: user.name ?? undefined,
            image: user.image ?? undefined,
          },
          create: {
            email: user.email,
            name: user.name ?? null,
            image: user.image ?? null,
          },
        });
      } catch (error) {
        console.error("Gagal mencatat user login ke database:", error);
        // Tetap izinkan login jika DB sedang belum siap atau log error secara jelas
      }

      return true;
    },

    async jwt({ token, account }) {
      if (account) {
        const grantedScope =
          typeof account.scope === "string" ? account.scope : "";
        const hasDrivePermission = hasGoogleDriveScope(grantedScope);

        return {
          ...token,
          accessToken: account.access_token,
          refreshToken: account.refresh_token ?? token.refreshToken,
          accessTokenExpires: account.expires_at
            ? account.expires_at * 1000
            : Date.now() + 3600 * 1000,
          scope: grantedScope,
          hasDrivePermission,
          error: undefined,
        };
      }

      if (
        token.accessTokenExpires &&
        Date.now() < token.accessTokenExpires - 60_000
      ) {
        return token;
      }

      return refreshGoogleAccessToken(token);
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub;
        session.user.isAdmin = isAdminUser(session.user.email);
      }
      session.accessToken = token.accessToken;
      session.error = token.error;
      session.hasDrivePermission =
        typeof token.hasDrivePermission === "boolean"
          ? token.hasDrivePermission
          : Boolean(token.accessToken) &&
            token.error !== "RefreshAccessTokenError" &&
            token.error !== "MissingRefreshToken";
      return session;
    },
  },
};
