import {editorialMetadata,SeoHeading,SeoSections} from "@/lib/editorial";
import {getStoreContent} from "@eclat/db";
import Link from "next/link";
import {WhatsAppLink} from "@/components/WhatsAppLink";
import { siteConfig } from "@eclat/config";
import type { Metadata } from "next";

const metadata: Metadata = {
  title: `Returns Policy | 7 Days | ${siteConfig.name}`,
  description:
    "Return unused items within 7 days in original condition. Hygiene limits on opened cosmetics. Contact Éclat by Tuba support.",
  alternates: { canonical: `${siteConfig.url}/returns` },
};

export default async function ReturnsPage(){const content=await getStoreContent();
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold text-[#2D2A2B]"><SeoHeading path="/returns" fallback={'Returns policy'}/></h1>
      <p className="mt-4 text-sm leading-relaxed text-[#2D2A2B]">
        You may return <strong>unused</strong> items in original packaging within{" "}
        <strong>7 days</strong> of delivery.
      </p>
      <h2 className="mt-10 text-xl font-semibold text-[#2D2A2B]">Conditions</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#6B5E62]">
        <li>Product must be unused and resellable</li>
        <li>Include original outer packaging when possible</li>
        <li>Opened cosmetics may be refused for hygiene reasons</li>
        <li>Damaged-in-transit orders: contact us with photos within 48 hours</li>
      </ul>
      <h2 className="mt-10 text-xl font-semibold text-[#2D2A2B]">How to start a return</h2>
      <div className="mt-4"><WhatsAppLink message="Hi Éclat by Tuba! I would like help with a return. My order number is:" label="Request a return on WhatsApp"/></div><p className="mt-3 text-sm text-[#6B5E62]">
        Alternatively, email{" "}
        <a href={"mailto:"+(siteConfig.email||"eclatbytuba@gmail.com")} className="text-[#C45C7A] underline">
          {siteConfig.email||"eclatbytuba@gmail.com"}
        </a>{" "}
        with your order number and reason. We will confirm next steps. See also{" "}
        <Link href="/shipping" className="text-[#C45C7A] underline">
          shipping & COD
        </Link>
        .
      </p>
    {content.returnsNote&&<section className="mt-5 rounded-xl border bg-white p-4 text-sm whitespace-pre-wrap">{content.returnsNote}</section>}<SeoSections path="/returns"/></main>
  );
}

export async function generateMetadata(){return editorialMetadata("/returns",metadata)}

export const dynamic="force-dynamic";
