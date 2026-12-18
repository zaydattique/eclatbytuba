import {merchantReturnPolicy} from "@/lib/merchant-schema";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import "./globals.css";
import {getStoreContent} from "@eclat/db";
import { siteConfig } from "@eclat/config";
import {WishlistProvider} from "@/context/WishlistContext";
import {ShoppingFeedback} from "@/components/ShoppingFeedback";
import {NavigationFeedback} from "@/components/NavigationFeedback";
import { CartProvider } from "@/context/CartContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AnalyticsBeacon } from "@/components/AnalyticsBeacon";
import { PixelScripts } from "@/components/PixelScripts";

const plusJakarta = localFont({src:"./fonts/PlusJakartaSans.ttf",weight:"200 800",variable:"--font-sans",display:"swap"});

export const dynamic = "force-dynamic";

const baseMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} | Soft Gloss Beauty Pakistan`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  
  alternates: { types: {"application/json":"/catalogue.json"} },
  ...(process.env.GOOGLE_SITE_VERIFICATION?{verification:{google:process.env.GOOGLE_SITE_VERIFICATION}}:{}),
  icons: {icon:"/brand-mark.svg"},
  openGraph: {
    type: "website",
    locale: "en_PK",
    url: siteConfig.url,
    siteName: siteConfig.name,
    images:[{url:"/share-card.png",width:1200,height:630,alt:"Éclat by Tuba — A little beauty mail"}],
    title: siteConfig.name,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    images: ["/share-card.png"],
    
    title: siteConfig.name,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
  },
  other: {
    "mobile-web-app-capable": "yes",
    ...(process.env.BING_SITE_VERIFICATION?{"msvalidate.01":process.env.BING_SITE_VERIFICATION}:{}),
  },
};

export async function generateMetadata():Promise<Metadata>{const c=await getStoreContent();return {...baseMetadata,icons:{icon:c.faviconUrl||"/brand-icon.webp"}}}
export const viewport: Viewport = {
  themeColor: "#C45C7A",
  width: "device-width",
  initialScale: 1,
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  "@id": siteConfig.url+"/#store",
  name: siteConfig.name,
  url: siteConfig.url,
  logo: `${siteConfig.url}/brand-icon.webp`,
  sameAs:["https://www.instagram.com/eclatbytuba/","https://www.facebook.com/eclatbytuba/","https://www.tiktok.com/@eclatbytuba"],
  currenciesAccepted:"PKR",
  paymentAccepted:"Cash on delivery",
  hasMerchantReturnPolicy:merchantReturnPolicy,
  description: siteConfig.description,
  email: siteConfig.email,
  areaServed: {
    "@type": "Country",
    name: "Pakistan",
  },
  contactPoint:{"@type":"ContactPoint",telephone:siteConfig.whatsappDisplay,contactType:"customer service",areaServed:"PK"},
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const content=await getStoreContent();
  return (
    <html lang="en-PK">
      <body
        className={`${plusJakarta.variable} font-sans antialiased`}
        style={{ backgroundColor: "#FFF6F6", color: "#2D2A2B" }}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({...orgJsonLd,logo:new URL(content.logoUrl&&content.logoUrl!=="/brand-logo.webp"?content.logoUrl:"/brand-wordmark.svg",siteConfig.url).href}).replace(/</g,"\\u003c") }}
        />
        <CartProvider><WishlistProvider>
          <Header announcement={content.announcement} logoUrl={content.logoUrl} navLabels={{shop:content.shopLabel,collections:content.collectionLabel,guides:content.guideLabel}} checkoutEnabled={process.env.COD_CHECKOUT_ENABLED==="true"}/>
          <div id="main-content">{children}</div>
          <Footer introduction={content.footerText}/>
          <PixelScripts />
          <Suspense fallback={null}>
            <AnalyticsBeacon />
          </Suspense>
        <Suspense fallback={null}><NavigationFeedback/></Suspense><ShoppingFeedback/></WishlistProvider></CartProvider>
      </body>
    </html>
  );
}
