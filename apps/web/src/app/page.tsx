import Link from "next/link";
import { Button } from "@eclat/ui";
import { ProductCard } from "@eclat/ui";
import { siteConfig } from "@eclat/config";
import { getFeaturedProducts } from "@/lib/products";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Éclat by Tuba | Soft Gloss Beauty Pakistan | COD | Rs 250 Shipping",
  description:
    "Shop lip gloss, lip care, makeup kits and everyday beauty favourites in Pakistan. Cash on delivery and nationwide standard delivery.",
  alternates: { canonical: process.env.NEXT_PUBLIC_APP_URL || "https://eclatbytuba.store" },
};

export default async function HomePage() {
  const featured = await getFeaturedProducts();

  return (
    <main>
      <section className="relative overflow-hidden px-4 pt-5 md:px-6 md:pt-8"><div className="mx-auto max-w-6xl overflow-hidden rounded-[24px] border border-[#F0D6E0] bg-[#FFF0F5]"><picture><source media="(max-width: 640px)" srcSet="/media/brand/hero-small.webp"/><img src="/media/brand/hero-desktop.webp" width="1600" height="533" alt="" fetchPriority="high" className="aspect-[3/1] h-auto w-full object-cover"/></picture></div></section>
      <section className="relative overflow-hidden px-5 py-8 md:py-12">
        <div className="mx-auto grid max-w-6xl items-center gap-8 rounded-[28px] border border-[#F0D6E0] bg-[#FFFDF9] p-6 md:grid-cols-2 md:p-12">
          <div className="text-center md:text-left">
            <p className="mb-4 inline-flex rounded-full border border-[#F0D6E0] bg-[#FFF0F5] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#A84A66]">A little beauty boutique</p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#2D2A2B] md:text-6xl">Makeup & beauty in <span className="text-[#A84A66]">Pakistan</span></h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-[#6B5E62]">Discover pretty lip glosses, makeup kits and everyday beauty favourites. A little boutique for your daily glam and gifting.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start"><Link href="/products"><Button size="lg">Explore the boutique</Button></Link><Link href="/collections/lip-gloss"><Button variant="outline" size="lg">Find your shade</Button></Link></div>
            <p className="mt-5 text-xs text-[#6B5E62]">Cash on delivery · Pakistan · Standard shipping Rs 250</p>
          </div>
          <div className="relative mx-auto w-full max-w-[470px]">
            {/* Original decorative illustration, not a product photograph. */}
            <img src="/beauty-world.svg" width="560" height="420" alt="" className="h-auto w-full" loading="lazy"/>
            <div className="absolute bottom-4 right-2 rotate-3 rounded-xl border border-[#F0D6E0] bg-white px-4 py-2 text-xs font-semibold text-[#A84A66] shadow-sm">Little beauty finds</div>
          </div>
        </div>
      </section>

      <section className="border-t border-[#F0D6E0] px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex items-end justify-between">
            <h2 className="text-2xl font-semibold text-[#2D2A2B]">Boutique picks</h2>
            <Link href="/products" className="text-sm text-[#C45C7A] hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
            {featured.map((product) => (
              <ProductCard
                key={product.id}
                name={product.name}
                price={product.price}
                compareAtPrice={null}
                imageUrl={product.images[0]}
                href={`/products/${product.slug}`}
                inventory={product.inventory}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#F0D6E0] bg-white px-6 py-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-xl font-semibold text-[#2D2A2B]">Shop by collection</h2>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <Link
              href="/collections/lip-sets"
              className="rounded-full border border-[#F0D6E0] px-4 py-2 text-[#2D2A2B] hover:border-[#C45C7A]"
            >
              Lip sets
            </Link>
            <Link
              href="/collections/lip-gloss"
              className="rounded-full border border-[#F0D6E0] px-4 py-2 text-[#2D2A2B] hover:border-[#C45C7A]"
            >
              Lip gloss
            </Link>
            <Link
              href="/collections/lipstick"
              className="rounded-full border border-[#F0D6E0] px-4 py-2 text-[#2D2A2B] hover:border-[#C45C7A]"
            >
              Lipstick
            </Link>
            <Link
              href="/collections/cosmetic-kits"
              className="rounded-full border border-[#F0D6E0] px-4 py-2 text-[#2D2A2B] hover:border-[#C45C7A]"
            >
              Kits
            </Link>
            <Link
              href="/collections/nails"
              className="rounded-full border border-[#F0D6E0] px-4 py-2 text-[#2D2A2B] hover:border-[#C45C7A]"
            >
              Nails
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
