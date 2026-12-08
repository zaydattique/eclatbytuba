import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { MainContent } from "@/components/MainContent";

const plusJakarta = Plus_Jakarta_Sans({ subsets: ["latin"] });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Admin | Éclat by Tuba",
    template: "%s | Éclat Admin",
  },
  description: "Admin dashboard for Éclat by Tuba",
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
