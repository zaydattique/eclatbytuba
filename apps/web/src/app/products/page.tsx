import Link from "next/link";
import {ProductCard} from "@/components/StoreProductCard";
import { siteConfig } from "@eclat/config";
import { getAllProducts, getCategories } from "@/lib/products";
import type { Metadata } from "next";

const metadata: Metadata = {
  title: `Shop Soft Gloss Beauty Pakistan | COD | ${siteConfig.name}`,
  description:
    "Shop lip sets, gloss, kits and more in Pakistan. Nationwide COD, flat shipping Rs 250. Soft-gloss beauty at Éclat by Tuba.",
  alternates: { canonical: `${siteConfig.url}/products` },
};

interface Props {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}

export async function generateMetadata({searchParams:pending}:Props):Promise<Metadata>{const searchParams=await pending;return {...metadata,...(searchParams.q||searchParams.sort||searchParams.category?{robots:{index:false,follow:true}}:{})}}
export default async function ProductsPage({ searchParams:pending }: Props) {
  const searchParams=await pending;
  const category = typeof searchParams.category==="string"?searchParams.category:undefined;
  // Prefer collections URLs — redirect-style hint via links below
  const [all, categories] = await Promise.all([
    getAllProducts(category),
    getCategories(),
  ]);

  const q=(typeof searchParams.q==="string"?searchParams.q:"").trim().slice(0,100); const products=all.filter(p=>!q||[p.name,p.slug,p.category?.name,...p.tags].join(" ").toLowerCase().includes(q.toLowerCase())); if(searchParams.sort==="price-low")products.sort((a,b)=>Number(a.price)-Number(b.price));if(searchParams.sort==="price-high")products.sort((a,b)=>Number(b.price)-Number(a.price));
  return (
    <main className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <div className="mb-4">
        <h1 className="text-3xl font-semibold text-[#2D2A2B] md:text-4xl">
          Shop soft-gloss beauty in Pakistan
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#6B5E62]">
          {products.length} piece{products.length !== 1 ? "s" : ""} · COD · Shipping
          Rs 250 nationwide. Find your next beauty favourite.
        </p>
      </div>

      <form action="/products" className="mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-[#EAD2DA] bg-white p-3"><input name="q" defaultValue={q} aria-label="Search products" placeholder="Search makeup, shades, brands..." className="min-w-0 flex-1 rounded-full border border-[#EAD2DA] px-4 py-3 text-sm"/><select name="sort" aria-label="Sort products" defaultValue={searchParams.sort||""} className="rounded-xl border border-[#EAD2DA] p-3 text-sm"><option value="">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select>{category&&<input type="hidden" name="category" value={category}/>}<button className="rounded-full bg-[#792845] px-5 py-3 text-sm font-semibold text-white">Search</button></form>
      <div className="mb-10 flex flex-wrap gap-3">
        <Link
          href="/products"
          className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
            !category
              ? "border-[#C45C7A] bg-[#C45C7A] text-white"
              : "border-[#F0D6E0] hover:border-[#C45C7A]"
          }`}
        >
          All
        </Link>
        {(categories as any[]).map((cat) => (
          <Link
            key={cat.slug}
            href={`/collections/${cat.slug}`}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              category === cat.slug
                ? "border-[#C45C7A] bg-[#C45C7A] text-white"
                : "border-[#F0D6E0] hover:border-[#C45C7A]"
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="py-8 text-center text-[#6B5E62]">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
          {products.map((product) => (
            <ProductCard key={product.id} productId={product.id}
              name={product.name}
              price={product.price}
              compareAtPrice={null}
              imageUrl={product.images[0]}
              href={`/products/${product.slug}`}
              inventory={product.inventory}
            />
          ))}
        </div>
      )}
    </main>
  );
}
