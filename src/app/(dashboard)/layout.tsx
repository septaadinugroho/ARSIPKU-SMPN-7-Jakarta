import React from "react";
import { IdleTimeoutGuard } from "@/components/auth/IdleTimeoutGuard";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <IdleTimeoutGuard />
      {children}
    </>
  );
}
