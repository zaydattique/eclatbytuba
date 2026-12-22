import {editorialMetadata,SeoHeading,SeoSections,redirectLegacy} from "@/lib/editorial";
import {publicGuides} from "@eclat/db";
import Link from "next/link";
import {BeautyArt} from "@/components/BeautyArt";

import {available,priceRange} from "@/lib/shop-discovery";
import {ProductCard} from "@/components/StoreProductCard";
import { siteConfig } from "@eclat/config";
import { getAllProducts, getCategories } from "@/lib/products";
import { collectionCanonical,commercialCollections,collectionAdvice } from "@/lib/seo";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

async function baseMetadata({ params }: Props): Promise<Metadata> {
  const {slug}=await params;
  const categories = await getCategories();
  const cat = (categories as any[]).find((c) => c.slug === slug);
  if (!cat) return { title: "Collection" };
  const title = commercialCollections[cat.slug]?.title||`${cat.name} Online in Pakistan`;
  const description = (commercialCollections[cat.slug]?.intro||cat.description||`Shop ${cat.name} in Pakistan.`).slice(0,160);
  const canonical = collectionCanonical(cat.slug);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website", images:[{url:"/share-card.png",width:1200,height:630,alt:siteConfig.name}] },
    twitter:{card:"summary_large_image",title,description,images:["/share-card.png"]},
  };
}

export default async function CollectionPage({ params }: Props) {
 const guidePaths=new Set((await publicGuides()).map(g=>g.slug));
  const {slug}=await params;
  const categories = await getCategories();
  const cat = (categories as any[]).find((c) => c.slug === slug);
  if (!cat) return redirectLegacy("/collections/"+slug);

  const products = (await getAllProducts(cat.slug)).sort((a,b)=>Number(available(b))-Number(available(a))||Number(b.isFeatured)-Number(a.isFeatured));
  const canonical = collectionCanonical(cat.slug);
  const commercial=commercialCollections[cat.slug];
  const advice=collectionAdvice[cat.slug];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
          {
            "@type": "ListItem",
            position: 2,
            name: "Shop",
            item: `${siteConfig.url}/products`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: cat.name,
            item: canonical,
          },
        ],
      },
      {
        "@type": "CollectionPage",
        name: `${cat.name} Pakistan`,
        description: `Shop ${cat.name} with COD and Rs 250 shipping nationwide.`,
        url: canonical,
      },
      {
        "@type": "ItemList",
        itemListElement: products.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${siteConfig.url}/products/${p.slug}`,
          name: p.name,
        })),
      },
    ],
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-3 sm:px-6 sm:py-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g,"\\u003c") }}
      />

      <nav className="mb-2 text-xs text-[#6B5E62]">
        <Link href="/" className="hover:text-[#C45C7A]">
          Home
        </Link>
        <span className="mx-1">/</span>
        <Link href="/products" className="hover:text-[#C45C7A]">
          Shop
        </Link>
        <span className="mx-1">/</span>
        <span className="text-[#2D2A2B]">{cat.name}</span>
      </nav>

      <div className="flex items-center justify-between gap-2 rounded-[20px] border border-[#EAD2DA] bg-[#FFF8F3] p-3"><div><h1 className="text-xl font-semibold text-[#2D2A2B] md:text-3xl">
        <SeoHeading path={"/collections/"+slug} fallback={commercial?.title||cat.name+" in Pakistan"}/>
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#6B5E62]">
        {commercial?.intro||cat.description||"Explore current prices and shop your favourites."}
      </p>
      <p className="mt-2 text-sm font-medium text-[#2D2A2B]">
        COD · Shipping Rs 250 · All Pakistan
      </p>

      </div><BeautyArt kind={cat.slug} className="h-20 w-20 shrink-0 sm:h-24 sm:w-24"/></div>
      <Link href="/collections" className="mt-4 inline-block text-sm font-semibold text-[#792845] underline">Explore all collections</Link>
      <div className="mt-3 flex flex-wrap gap-2">{commercial?.links.map(([href,label])=><Link key={href} href={href} className="rounded-full border border-[#EAD2DA] bg-white px-3 py-2 text-xs font-semibold text-[#792845]">{label}</Link>)}</div>
      {cat.slug==="lip-gloss"&&<nav aria-label="More lip collections" className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-[#792845]"><Link prefetch={false} href="/collections/lip-sets" className="underline">Lip sets &amp; combos</Link><Link prefetch={false} href="/collections/lipstick" className="underline">Lipsticks &amp; colour sets</Link></nav>}
      {products.length === 0 ? (
        <p className="mt-16 text-center text-[#6B5E62]">No products in this collection yet.</p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
          {products.map((product) => (
            <ProductCard key={product.id} productId={product.id}
              name={product.name}
              price={priceRange(product).min} maxPrice={priceRange(product).max} checkoutEnabled={process.env.COD_CHECKOUT_ENABLED==="true"}
              compareAtPrice={null}
              imageUrl={product.images[0]}
              href={`/products/${product.slug}`}
              inventory={available(product)?Math.max(1,product.inventory):0}
            />
          ))}
        </div>
      )}

      {advice&&<section className="mt-4 rounded-xl border border-[#EAD2DA] bg-white p-3"><h2 className="text-base font-semibold text-[#792845]">How to choose {cat.name.toLowerCase()}</h2><p className="mt-1 text-sm leading-relaxed text-[#65535B]">{advice.copy}</p>{guidePaths.has(advice.guide)&&<Link href={"/guides/"+advice.guide} className="mt-2 inline-block text-sm font-semibold text-[#792845] underline">{advice.label} →</Link>}</section>}
    <SeoSections path={"/collections/" + (await params).slug}/><nav className="my-4"><a href="/basket-planner" className="font-semibold text-[#792845] underline">Plan a makeup basket or gift</a></nav></main>
  );
}

export async function generateMetadata(props:Props):Promise<Metadata>{const p=await props.params;return editorialMetadata("/collections/"+p.slug,await baseMetadata(props))}

export const dynamic="force-dynamic";
