import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    !pathname.startsWith("/api/") &&
    (pathname.includes(".") ||
      /\.(?:png|jpg|jpeg|gif|webp|svg|ico)$/i.test(pathname))
  ) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const isAuthPage = pathname.startsWith("/login");
  const isProtectedApi =
    pathname.startsWith("/api/archives") ||
    pathname.startsWith("/api/employees") ||
    pathname.startsWith("/api/drive") ||
    pathname.startsWith("/api/notifications");

  if (!token) {
    if (isProtectedApi) {
      return NextResponse.json(
        { error: "Sesi berakhir. Silakan masuk kembali dengan akun Google." },
        { status: 401 }
      );
    }

    if (!isAuthPage) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  } else if (isAuthPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|logo-smpn7.png|api/auth).*)",
  ],
};
