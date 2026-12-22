import {publicGuides,publishedSeoPages} from "@eclat/db";
import Link from "next/link";
import {cities} from "@/lib/delivery-cities";
import { siteConfig,guideContributor,resolveGuideAuthor } from "@eclat/config";
import { getAllProducts, getCategories } from "@/lib/products";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `HTML Sitemap | ${siteConfig.name}`,
  description: "All main pages, collections, guides, and products.",
  alternates: { canonical: `${siteConfig.url}/site-map` },
};

export const dynamic="force-dynamic";
export default async function HtmlSitemapPage() {
 const editorial=await publishedSeoPages();
 const indexed=(path:string)=>editorial.get(path)?.published?.indexable!==false;
 const guideDirectory=(await publicGuides()).filter(g=>indexed(g.href));
  const [products, categories] = await Promise.all([
    getAllProducts(),
    getCategories(),
  ]);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-semibold text-[#2D2A2B]">Sitemap</h1>
      <p className="mt-2 text-sm text-[#6B5E62]">
        Human-readable map of {siteConfig.name}.
      </p>

      <h2 className="mt-10 text-lg font-semibold text-[#2D2A2B]">Main</h2>
      <ul className="mt-2 space-y-1 text-sm text-[#C45C7A]">
        {["/basket-planner", "/", "/products", "/collections", "/about", "/shipping", "/returns", "/contact", "/privacy", "/terms", "/guides", "/delivery"].map(
          (p) => (
            <li key={p}>
              <Link href={p} className="underline">
                {p === "/" ? "Home" : p}
              </Link>
            </li>
          )
        )}
      </ul>

      <h2 className="mt-10 text-lg font-semibold text-[#2D2A2B]">Collections</h2>
      <ul className="mt-2 space-y-1 text-sm text-[#C45C7A]">
        {(categories as any[]).filter(c=>indexed("/collections/"+c.slug)).map((c) => (
          <li key={c.slug}>
            <Link href={`/collections/${c.slug}`} className="underline">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-semibold text-[#2D2A2B]">Guides</h2>
      {guideDirectory.some(g=>resolveGuideAuthor(g)==="zaid-attique")&&<Link className="text-sm underline" href={guideContributor.path}>Guides by {guideContributor.name}</Link>}
      <ul className="mt-2 space-y-1 text-sm text-[#C45C7A]">
        {guideDirectory.map(g=><li key={g.slug}><Link href={g.href} className="underline">{editorial.get(g.href)?.published?.title||g.title}</Link></li>)}
      </ul>

      <h2 className="mt-10 text-lg font-semibold text-[#2D2A2B]">Delivery by city</h2>
      <ul className="mt-2 space-y-1 text-sm text-[#792845]">{cities.filter(c=>indexed("/delivery/"+c.slug)).map(c=><li key={c.slug}><Link prefetch={false} href={"/delivery/"+c.slug} className="underline">Makeup delivery in {c.name}</Link></li>)}</ul>
      <h2 className="mt-10 text-lg font-semibold text-[#2D2A2B]">
        Products
      </h2>
      <ul className="mt-2 columns-1 gap-4 text-sm text-[#C45C7A] sm:columns-2">
        {products.filter(p=>p.metadata?.editorial?.indexable!==false).map((p) => (
          <li key={p.id} className="break-inside-avoid">
            <Link href={`/products/${p.slug}`} className="underline">
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
