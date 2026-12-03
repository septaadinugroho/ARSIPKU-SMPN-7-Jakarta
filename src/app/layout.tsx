import type { Metadata } from "next";
import { Providers } from "@/components/providers/Providers";
import { THEME_INIT_SCRIPT } from "@/components/providers/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "ARSIPKU SMPN 7 Jakarta — Arsip Kepegawaian & Tata Usaha",
  description:
    "ARSIPKU (Arsip Kepegawaian & Tata Usaha) internal SMPN 7 Jakarta berbasis Next.js, PostgreSQL, dan Google Drive.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
