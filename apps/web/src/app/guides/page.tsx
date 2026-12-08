import {buyingGuides} from "@/lib/buying-guides";
import Link from "next/link";
import { siteConfig } from "@eclat/config";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `Beauty Guides Pakistan | COD Shopping Tips | ${siteConfig.name}`,
  description:
    "Guides for Rhode lip peptide, Kiko 3D Hydra, lip sets under Rs 2000, and COD shopping in Pakistan.",
  alternates: { canonical: `${siteConfig.url}/guides` },
};

const GUIDES = [
 ...buyingGuides.map(g=>({href:"/guides/"+g.slug,title:g.title,blurb:g.desc})),
 {href:"/guides/rhode-vs-kiko",title:"Rhode or Kiko? Find your lip look",blurb:"Compare prices, formats and delivery costs."},
 {href:"/delivery",title:"Beauty delivery by city",blurb:"Useful address tips for Pakistan’s major cities."},
  {
    href: "/guides/rhode-lip-peptide-pakistan",
    title: "Rhode Lip Peptide in Pakistan",
    blurb: "Compare the individual lip tint and four-piece set.",
  },
  {
    href: "/guides/kiko-3d-hydra-pakistan",
    title: "Kiko 3D Hydra Lipgloss Pakistan",
    blurb: "Six shade ideas, current price and delivery.",
  },
  {
    href: "/guides/lip-sets-under-2000",
    title: "Lip sets under Rs 2000",
    blurb: "Budget soft-gloss sets with COD and Rs 250 shipping.",
  },
  {
    href: "/guides/everyday-glam-kit",
    title: "Everyday Glam Kit",
    blurb: "What’s inside the Éclat kit and who it’s for.",
  },
];

export default function GuidesIndexPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold text-[#2D2A2B]">
        Beauty guides for Pakistan
      </h1>
      <p className="mt-3 text-sm text-[#6B5E62]">
        A little inspiration for your next makeup look, from shade ideas to shopping tips.
      </p>
      <ul className="mt-10 space-y-4">
        {GUIDES.map((g) => (
          <li
            key={g.href}
            className="rounded-[16px] border border-[#F0D6E0] bg-white p-4"
          >
            <Link href={g.href} className="text-base font-semibold text-[#C45C7A]">
              {g.title}
            </Link>
            <p className="mt-1 text-sm text-[#6B5E62]">{g.blurb}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
