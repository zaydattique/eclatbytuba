import {editorialMetadata,SeoHeading,SeoSections} from "@/lib/editorial";
import {publicGuides} from "@eclat/db";
import Link from "next/link";
import { siteConfig,guideContributor,resolveGuideAuthor } from "@eclat/config";
import type { Metadata } from "next";

const metadata: Metadata = {
  title: `Beauty Guides Pakistan | COD Shopping Tips | ${siteConfig.name}`,
  description:
    "Guides for Rhode lip peptide, Kiko 3D Hydra, lip sets under Rs 2000, and COD shopping in Pakistan.",
  alternates: { canonical: `${siteConfig.url}/guides` },
};


export const dynamic="force-dynamic";
export default async function GuidesIndexPage() {
 const guideDirectory=await publicGuides();
  return (
    <main className="mx-auto max-w-5xl px-3 py-4 sm:px-5">
      <h1 className="text-3xl font-semibold text-[#2D2A2B]"><SeoHeading path="/guides" fallback={'Shop by look, budget & occasion'}/></h1>
      <p className="mt-3 text-sm text-[#6B5E62]">
        Compare prices, choose shades and find the right beauty set for your budget.
      </p>
      {guideDirectory.some(g=>resolveGuideAuthor(g)==="zaid-attique")&&<p className="mt-3 text-sm"><Link className="font-semibold text-[#792845] underline" href={guideContributor.path}>Meet contributor {guideContributor.name} ({guideContributor.byline})</Link></p>}
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {guideDirectory.map((g) => (
          <li
            key={g.href}
            className="rounded-[16px] border border-[#F0D6E0] bg-white p-3"
          >
            <Link href={g.href} className="text-base font-semibold text-[#C45C7A]">
              {g.title}
            </Link>
            <p className="mt-1 text-sm text-[#6B5E62]">{g.desc}</p>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm"><Link href="/delivery" className="font-semibold text-[#792845] underline">Beauty delivery by city</Link> · Useful address tips for Pakistan’s major cities.</p>
    <SeoSections path="/guides"/><nav className="my-4"><a href="/basket-planner" className="font-semibold text-[#792845] underline">Plan a makeup basket or gift</a></nav></main>
  );
}

export async function generateMetadata(){return editorialMetadata("/guides",metadata)}
