import {editorialMetadata,SeoHeading,SeoSections} from "@/lib/editorial";

import Link from "next/link";
import { siteConfig } from "@eclat/config";
import type { Metadata } from "next";

const metadata: Metadata = {
  title: `About ${siteConfig.name} | Soft Gloss Beauty Pakistan`,
  description:
    "Lahore-based online makeup store with Pakistan-wide delivery, lip products and makeup deals.",
  alternates: { canonical: `${siteConfig.url}/about` },
};

export default async function AboutPage() {
  
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `About ${siteConfig.name}`,
    url: `${siteConfig.url}/about`,
    mainEntity: {
      "@type": "OnlineStore",
      "@id":siteConfig.url+"/#store",
      name: siteConfig.name,
      url: siteConfig.url,
      description: siteConfig.description,
      areaServed: "PK",
    },
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="text-3xl font-semibold text-[#2D2A2B]"><SeoHeading path="/about" fallback={`About ${siteConfig.name}`}/></h1>
      <p className="mt-4 text-sm leading-relaxed text-[#6B5E62]">
        Éclat by Tuba is a Lahore-based online makeup store.
      </p>
      <h2 className="mt-5 text-xl font-semibold text-[#2D2A2B]">What we stand for</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#6B5E62]">
        <li>Honest product pages with price, COD, and shipping upfront</li>
        <li>Verified buyer reviews only (linked to real orders)</li>
        <li>Easy browsing, clear product and shade information</li>
        <li>Order support and delivery information for Pakistan</li>
      </ul>
      <h2 className="mt-10 text-xl font-semibold text-[#2D2A2B]">Contact</h2>
      <p className="mt-3 text-sm text-[#6B5E62]">
        Email{" "}
        <a href={"mailto:"+(siteConfig.email||"eclatbytuba@gmail.com")} className="text-[#C45C7A] underline">
          {siteConfig.email||"eclatbytuba@gmail.com"}
        </a>
        . See also{" "}
        <Link href="/contact" className="text-[#C45C7A] underline">
          contact
        </Link>
        ,{" "}
        <Link href="/shipping" className="text-[#C45C7A] underline">
          shipping & COD
        </Link>
        , and{" "}
        <Link href="/returns" className="text-[#C45C7A] underline">
          returns
        </Link>
        .
      </p>
    <SeoSections path="/about"/></main>
  );
}

export async function generateMetadata(){return editorialMetadata("/about",metadata)}

export const dynamic="force-dynamic";
