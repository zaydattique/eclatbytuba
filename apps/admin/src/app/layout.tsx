import {cookies} from "next/headers";import {verifySessionToken,SESSION_COOKIE,mayAccess} from "@eclat/auth";import {ADMIN_NAV} from "@/lib/nav";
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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token=(await cookies()).get(SESSION_COOKIE)?.value;const user=token?await verifySessionToken(token):null;const links=user?ADMIN_NAV.filter(item=>mayAccess(user,item.href)):[];
  return (
    <html lang="en">
      <body className={`${plusJakarta.className} antialiased bg-gray-50 text-gray-900`}>
        <Sidebar links={links}/>
        <MainContent>{children}</MainContent>
      </body>
    </html>
  );
}
