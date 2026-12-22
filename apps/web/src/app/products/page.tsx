import {editorialMetadata,SeoHeading,SeoSections} from "@/lib/editorial";
import Link from "next/link";
import {BeautyPostcard} from "@/components/BeautyPostcard";
import {RecentlyViewed} from "@/components/RecentlyViewed";
import {ProductCard} from "@/components/StoreProductCard";
import { siteConfig } from "@eclat/config";
import { getAllProducts, getCategories } from "@/lib/products";
import {available,matchesLook,looks,searchProduct,shopScopeHref,shopFinishes,type ShopQuery} from "@/lib/shop-discovery";
import type { Metadata } from "next";

const metadata: Metadata = {
  title: {absolute:"Shop Makeup Online in Pakistan | Éclat by Tuba"},
  description:
    "Shop lip sets, gloss, makeup deals and more in Pakistan. Nationwide COD, flat shipping Rs 250. Soft-gloss beauty at Éclat by Tuba.",
  alternates: { canonical: `${siteConfig.url}/products` },
};

interface Props {
  searchParams: Promise<ShopQuery>;
}

export async function generateMetadata({searchParams:pending}:Props):Promise<Metadata>{const searchParams=await pending;const base=await editorialMetadata("/products",metadata);return {...base,...(searchParams.q||searchParams.sort||searchParams.category||searchParams.look||searchParams.budget||searchParams.stock||searchParams.selection!==undefined||searchParams.finish||searchParams.shade||searchParams.page?{robots:{index:false,follow:true}}:{})}}
export default async function ProductsPage({ searchParams:pending }: Props) {
  const searchParams=await pending;
  const category = typeof searchParams.category==="string"?searchParams.category:undefined;
  // Prefer collections URLs — redirect-style hint via links below
  const [all, categories] = await Promise.all([
    getAllProducts(category),
    getCategories(),
  ]);

  const q=(typeof searchParams.q==="string"?searchParams.q:"").trim().slice(0,100); const look=looks.find(l=>l.id===searchParams.look);const budget=["1000","2000","3000"].includes(searchParams.budget||"")?Number(searchParams.budget):0;const shared=typeof searchParams.selection==="string"?[...new Set(searchParams.selection.split(",").filter(s=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=180))].slice(0,12):[];const checkoutEnabled=process.env.COD_CHECKOUT_ENABLED==="true";
  const products=all.filter(p=>(searchParams.selection===undefined||shared.includes(p.slug))&&(!look||(available(p)&&matchesLook(p,look.id)))).flatMap(p=>{const match=searchProduct(p,{...searchParams,q},checkoutEnabled);return match?[match]:[]});
  products.sort((a,b)=>searchParams.sort==="price-low"?a.min-b.min:searchParams.sort==="price-high"?b.max-a.max:searchParams.sort==="name"?a.product.name.localeCompare(b.product.name):Number(b.purchasable)-Number(a.purchasable)||Number(b.product.isFeatured)-Number(a.product.isFeatured));
  const pageSize=24,totalPages=Math.max(1,Math.ceil(products.length/pageSize));
  const page=Math.min(totalPages,Math.max(1,Number.isSafeInteger(Number(searchParams.page))?Number(searchParams.page):1));
  const pageHref=(n:number)=>{const href=shopScopeHref(category,searchParams);const url=new URL(href,siteConfig.url);if(!url.pathname.startsWith("/products")){url.pathname="/products";if(category)url.searchParams.set("category",category)}if(n>1)url.searchParams.set("page",String(n));return url.pathname+url.search;};
  const scopedName=categories.find(c=>c.slug===category)?.name;

  return (
    <main className="mx-auto max-w-6xl px-3 py-3 sm:px-5 sm:py-4">
      <div className="mb-3">
        <h1 className="text-3xl font-semibold text-[#2D2A2B] md:text-4xl">
          {searchParams.selection!==undefined?"A little beauty wish list":look?look.label+" makeup":scopedName||<SeoHeading path="/products" fallback="Shop makeup"/>}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#6B5E62]">
          {products.length} product{products.length !== 1 ? "s" : ""}{products.length!==all.length?` matching ${all.length} in this scope`:""} · {checkoutEnabled?"COD · ":""}Rs 250 standard delivery per order.
        </p>
      </div>

      {look&&<p className="mb-2 text-sm text-[#792845]">{look.copy}</p>}<form action="/products" className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-[#EAD2DA] bg-white p-3"><input name="q" defaultValue={q} aria-label={scopedName?"Search "+scopedName:"Search all products"} placeholder={scopedName?"Search "+scopedName:"Search all makeup, shades, brands..."} className="min-w-0 flex-1 rounded-full border border-[#EAD2DA] px-4 py-3 text-sm"/><select name="sort" aria-label="Sort products" defaultValue={searchParams.sort||""} className="rounded-xl border border-[#EAD2DA] p-3 text-sm"><option value="">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name A–Z</option></select>{category&&<input type="hidden" name="category" value={category}/>} {look&&<input type="hidden" name="look" value={look.id}/>} {searchParams.selection!==undefined&&<input type="hidden" name="selection" value={shared.join(",")}/> }<label className="w-full text-xs font-semibold sm:w-auto">One item + delivery<select name="budget" defaultValue={budget||""} className="ml-1 rounded-lg border p-2 text-sm"><option value="">Any</option><option value="1000">Rs 1,000</option><option value="2000">Rs 2,000</option><option value="3000">Rs 3,000</option></select></label><label className="text-xs font-semibold">Finish<select name="finish" defaultValue={searchParams.finish||""} className="ml-1 rounded-lg border p-2 text-sm"><option value="">Any</option>{shopFinishes.map(f=><option value={f} key={f}>{f}</option>)}</select></label><label className="text-xs font-semibold">Shade<input name="shade" maxLength={60} defaultValue={typeof searchParams.shade==="string"?searchParams.shade:""} className="ml-1 max-w-28 rounded-lg border p-2 text-sm" placeholder="e.g. mauve"/></label><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="stock" value="1" defaultChecked={searchParams.stock==="1"}/>In stock only</label><button className="rounded-full bg-[#792845] px-5 py-3 text-sm font-semibold text-white">Apply filters</button><Link href={category?"/collections/"+category:"/products"} className="text-xs font-semibold underline">Clear filters</Link></form>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        <Link prefetch={false}
          href={shopScopeHref(undefined,searchParams)}
          className={`shrink-0 rounded-full border px-3 py-2 text-sm transition-colors ${
            !category
              ? "border-[#792845] bg-[#792845] text-white"
              : "border-[#F0D6E0] hover:border-[#C45C7A]"
          }`}
        >
          All
        </Link>
        {(categories as any[]).map((cat) => (
          <Link prefetch={false}
            key={cat.slug}
            href={shopScopeHref(cat.slug,searchParams)}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              category === cat.slug
                ? "border-[#792845] bg-[#792845] text-white"
                : "border-[#F0D6E0] hover:border-[#C45C7A]"
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {look&&<div className="mb-3"><BeautyPostcard url={"/products?look="+look.id} title={look.label+" inspiration"} label="Share this look"/></div>}
      {products.length === 0 ? (
        <p className="py-8 text-center text-[#6B5E62]">No products match this selection. <Link href="/products" className="underline">Clear filters</Link>.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
          {products.slice((page-1)*pageSize,page*pageSize).map(({product,min,max,image,variantId,matchLabel,matchedUnavailable,purchasable}) => (
            <ProductCard key={product.id} productId={product.id} name={product.name} price={min} maxPrice={max} imageUrl={image} href={`/products/${product.slug}${variantId?"?shade="+encodeURIComponent(variantId):""}`} variantId={variantId} matchLabel={matchLabel} matchedUnavailable={matchedUnavailable} inventory={purchasable?1:0} checkoutEnabled={checkoutEnabled}/>
          ))}
        </div>
      )}
      {totalPages>1&&<nav aria-label="Product pages" className="mt-4 flex flex-wrap items-center justify-center gap-2">{Array.from({length:totalPages},(_,i)=>i+1).map(n=><Link key={n} href={pageHref(n)} aria-current={n===page?"page":undefined} className={"grid h-11 min-w-11 place-items-center rounded-xl border text-sm font-semibold "+(n===page?"bg-[#792845] text-white":"bg-white text-[#792845]")}>{n}</Link>)}</nav>}
      {Object.keys(searchParams).length===0&&<SeoSections path="/products"/>}
      <RecentlyViewed/>
    </main>
  );
}
