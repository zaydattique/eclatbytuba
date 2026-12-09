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
    title: "Everyday Glam Deal",
    blurb: "What’s inside the Éclat kit and who it’s for.",
  },
];

export default function GuidesIndexPage() {
  return (
    <main className="mx-auto max-w-5xl px-3 py-4 sm:px-5">
      <h1 className="text-3xl font-semibold text-[#2D2A2B]">
        Shop by look, budget & occasion
      </h1>
      <p className="mt-3 text-sm text-[#6B5E62]">
        Compare prices, choose shades and find the right beauty set for your budget.
      </p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {GUIDES.map((g) => (
          <li
            key={g.href}
            className="rounded-[16px] border border-[#F0D6E0] bg-white p-3"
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
