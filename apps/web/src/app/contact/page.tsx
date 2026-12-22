import {editorialMetadata,SeoHeading,SeoSections} from "@/lib/editorial";
import {getStoreContent} from "@eclat/db";
import {WhatsAppLink} from "@/components/WhatsAppLink";
import { siteConfig } from "@eclat/config";
import type { Metadata } from "next";

const metadata: Metadata = {
  title: `Contact | ${siteConfig.name}`,
  description:
    "Contact Éclat by Tuba for orders, COD, shades, and delivery questions across Pakistan.",
  alternates: { canonical: `${siteConfig.url}/contact` },
};

export default async function ContactPage(){const content=await getStoreContent();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    email: siteConfig.email || "eclatbytuba@gmail.com",
    areaServed: "PK",
    contactPoint:{"@type":"ContactPoint",telephone:siteConfig.whatsappDisplay,contactType:"customer service",areaServed:"PK",availableLanguage:["en","ur"]},
  };

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="text-3xl font-semibold text-[#2D2A2B]"><SeoHeading path="/contact" fallback={'Contact us'}/></h1>
      <p className="mt-4 text-sm leading-relaxed text-[#6B5E62]">
        Questions about shades, COD, or delivery? We respond during business hours
        (Pakistan time).
      </p>
      <div className="mt-6 rounded-2xl border border-[#EAD2DA] bg-white p-4"><p className="mb-3 text-sm font-semibold">Official WhatsApp: {siteConfig.whatsappDisplay}</p><WhatsAppLink label="Orders, shades & returns" /></div><ul className="mt-8 space-y-3 text-sm text-[#2D2A2B]">
        <li>
          <strong>Email:</strong>{" "}
          <a href={"mailto:"+(siteConfig.email||"eclatbytuba@gmail.com")} className="text-[#C45C7A] underline">
            {siteConfig.email||"eclatbytuba@gmail.com"}
          </a>
        </li>
        <li>
          <strong>Orders:</strong> include your order number (e.g. ORD-123456)
        </li>
        <li>
          <strong>Service area:</strong> All Pakistan · COD · Shipping Rs 250
        </li>
      </ul>
    {content.contactNote&&<section className="mt-5 rounded-xl border bg-white p-4 text-sm whitespace-pre-wrap">{content.contactNote}</section>}<SeoSections path="/contact"/></main>
  );
}

export async function generateMetadata(){return editorialMetadata("/contact",metadata)}

export const dynamic="force-dynamic";
