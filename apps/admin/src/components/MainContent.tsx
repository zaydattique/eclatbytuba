"use client";

import { usePathname } from "next/navigation";

export function MainContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/login") {
    return <>{children}</>;
  }
  return <main className="min-h-screen p-4 pt-20 md:pt-8 md:p-8 md:ml-64">{children}</main>;
}
