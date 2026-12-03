import React from "react";

export function LiquidBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="orb-float absolute -left-24 -top-36 h-[520px] w-[520px] rounded-full bg-gradient-to-tr from-blue-500/40 to-indigo-400/30 opacity-40 blur-[90px] mix-blend-multiply dark:from-blue-600/35 dark:to-indigo-500/25 dark:opacity-55 dark:mix-blend-screen" />
      <div
        className="orb-float absolute -right-36 top-1/4 h-[580px] w-[580px] rounded-full bg-gradient-to-br from-cyan-400/35 to-sky-400/25 opacity-40 blur-[90px] mix-blend-multiply dark:from-cyan-500/25 dark:to-blue-400/20 dark:opacity-50 dark:mix-blend-screen"
        style={{ animationDelay: "-6s" }}
      />
      <div
        className="orb-float absolute bottom-8 left-1/3 h-[480px] w-[480px] rounded-full bg-gradient-to-bl from-purple-400/35 via-pink-400/25 to-indigo-400/25 opacity-40 blur-[90px] mix-blend-multiply dark:from-purple-600/30 dark:via-pink-500/20 dark:to-indigo-600/20 dark:opacity-50 dark:mix-blend-screen"
        style={{ animationDelay: "-12s" }}
      />
      <div
        className="orb-float absolute bottom-0 right-10 h-[400px] w-[400px] rounded-full bg-gradient-to-tr from-emerald-400/30 to-teal-300/25 opacity-40 blur-[90px] mix-blend-multiply dark:from-emerald-500/20 dark:to-teal-400/20 dark:opacity-45 dark:mix-blend-screen"
        style={{ animationDelay: "-16s" }}
      />
    </div>
  );
}
