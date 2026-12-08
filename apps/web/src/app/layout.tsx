import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import "./globals.css";
import { siteConfig } from "@eclat/config";
import { CartProvider } from "@/context/CartContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AnalyticsBeacon } from "@/components/AnalyticsBeacon";
import { PixelScripts } from "@/components/PixelScripts";
import { PlayElement } from "@/components/PlayElement";

const plusJakarta = localFont({src:"./fonts/PlusJakartaSans.ttf",weight:"200 800",variable:"--font-sans",display:"swap"});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | Soft Gloss Beauty Pakistan`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  manifest: "/manifest.webmanifest",
  icons: {icon:[{url:"/media/brand/favicon.ico"},{url:"/media/brand/icon-32.png",sizes:"32x32",type:"image/png"}],apple:"/media/brand/icon-180.png"},
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    images: [{ url: "/media/brand/og.jpg", width: 1200, height: 630, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/media/brand/og.jpg"],
    title: siteConfig.name,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#C45C7A",
  width: "device-width",
  initialScale: 1,
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: siteConfig.name,
  url: siteConfig.url,
  logo: `${siteConfig.url}/media/brand/logo.webp`,
  description: siteConfig.description,
  email: siteConfig.email,
  areaServed: {
    "@type": "Country",
    name: "Pakistan",
  },
  sameAs: [
    // Fill real profiles when live — empty sameAs hurts less than fake URLs
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-PK">
      <body
        className={`${plusJakarta.variable} font-sans antialiased`}
        style={{ background: "#FFF0F5", color: "#2D2A2B" }}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <PixelScripts />
        <CartProvider>
          <Header />
          {children}
          <Footer />
          <PlayElement />
          <Suspense fallback={null}>
            <AnalyticsBeacon />
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
