import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { MainContent } from "@/components/MainContent";

const plusJakarta = localFont({src:"./fonts/PlusJakartaSans.ttf",weight:"200 800",display:"swap"});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin | Éclat by Tuba",
    template: "%s | Éclat Admin",
  },
  description: "Admin dashboard for Éclat by Tuba",
  robots: {index:false,follow:false},
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${plusJakarta.className} antialiased bg-gray-50 text-gray-900`}>
        <Sidebar />
        <MainContent>{children}</MainContent>
      </body>
    </html>
  );
}
