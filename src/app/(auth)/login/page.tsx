"use client";

import React, { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  AlertCircle,
  Loader2,
  LockKeyhole,
} from "lucide-react";
import { LiquidBackground } from "@/components/ui/LiquidBackground";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

function LoginCard() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const callbackUrl = searchParams.get("callbackUrl") || "/";
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    await signIn("google", { callbackUrl });
  };

  return (
    <div className="liquid-glass relative z-10 w-full max-w-md overflow-hidden rounded-3xl">
      {/* Mini macOS Window Title Bar */}
      <div className="flex items-center justify-between border-b border-black/[0.06] bg-black/[0.02] px-6 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.02]">
        <div className="flex items-center gap-1.5">
          <span className="traffic-dot border border-[#E0443E] bg-[#FF5F56]" />
          <span className="traffic-dot border border-[#DEA123] bg-[#FFBD2E]" />
          <span className="traffic-dot border border-[#1AAB29] bg-[#27C93F]" />
        </div>
        <span className="text-[11px] font-semibold tracking-wider uppercase text-neutral-500 dark:text-neutral-400">
          Autentikasi Internal
        </span>
        <div className="w-10" />
      </div>

      <div className="p-8">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-black/10 bg-white/90 shadow-sm dark:border-white/15 dark:bg-white/95">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-smpn7.png"
              alt="Logo Resmi SMPN 7 Jakarta"
              className="w-full h-full object-contain p-1.5"
            />
          </div>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            SMPN 7 Jakarta &bull; HRIS
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
            Masuk ke ARSIPKU
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            Arsip Kepegawaian &amp; Tata Usaha Terpadu
          </p>
        </div>

        {/* Error Alert if NextAuth failed */}
        {error && (
          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF453A]" />
            <div>
              <p className="font-semibold">Autentikasi Gagal</p>
              <p className="mt-0.5">
                Terjadi kendala saat masuk dengan Google ({error}). Pastikan kredensial OAuth dan database sudah sesuai.
              </p>
            </div>
          </div>
        )}

        {/* Info Box */}
        <div className="mt-6 rounded-2xl border border-black/[0.06] bg-black/[0.025] p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#30D158]" />
            <div className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              Gunakan akun Google resmi atau akun pengelola kepegawaian untuk mengakses arsip, mengunggah dokumen ke Google Drive, dan mengekspor laporan Excel.
            </div>
          </div>
        </div>

        {/* Google Sign-In Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-black/10 bg-white/80 px-5 text-sm font-semibold text-neutral-800 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] backdrop-blur-md transition-all duration-150 hover:bg-white active:scale-[0.98] disabled:opacity-60 dark:border-white/15 dark:bg-white/[0.08] dark:text-white dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)] dark:hover:bg-white/[0.14] cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#0A84FF]" />
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          <span>
            {isLoading
              ? "Menghubungkan ke Google..."
              : "Masuk dengan Akun Google"}
          </span>
        </button>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-neutral-400 dark:text-neutral-500">
          <LockKeyhole className="h-3 w-3" />
          <span>
            &copy; {new Date().getFullYear()} SMPN 7 Jakarta &mdash; Akses
            Internal Kepegawaian
          </span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <LiquidBackground />

      {/* Floating Theme Toggle */}
      <div className="fixed right-5 top-5 z-20">
        <ThemeToggle />
      </div>

      <Suspense
        fallback={
          <div className="liquid-glass relative z-10 h-96 w-full max-w-md animate-pulse rounded-3xl" />
        }
      >
        <LoginCard />
      </Suspense>
    </main>
  );
}
