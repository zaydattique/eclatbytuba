import {redirectLegacy,ProductSections} from "@/lib/editorial";
import {publicGuides} from "@eclat/db";
import {merchantReturnPolicy,merchantShippingDetails,verifiedIdentity} from "@/lib/merchant-schema";
import {RecentlyViewed} from "@/components/RecentlyViewed";
import {available,lowestPrice,complementary,priceRange} from "@/lib/shop-discovery";
import {ShareProduct} from "@/components/ShareProduct";
import Link from "next/link";

import { getProductBySlug, getAllProducts } from "@/lib/products";
import { getProductReviews } from "@eclat/db";
import { AddToCartButton } from "./AddToCartButton";
import { ProductGallery } from "./ProductGallery";

import { ReviewsSection } from "./ReviewsSection";
import {ProductCard,FavouriteButton} from "@/components/StoreProductCard";
import { siteConfig, merchantListingDescription, merchantPack } from "@eclat/config";
import {
  buildSeoTitle,
  buildSeoDescription,
  buildAnswerFirst,
  buildLongDescription,
  buildProductFaqs,
  productCanonical,
  collectionAdvice,
} from "@/lib/seo";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>; searchParams: Promise<{ shade?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: "Product" };
  const seoProduct = {
    ...product,
    price: lowestPrice(product),
    compareAtPrice:
      product.compareAtPrice != null ? Number(product.compareAtPrice) : null,
  };
  const title = buildSeoTitle(seoProduct);
  const description = buildSeoDescription(seoProduct);
  const canonical = productCanonical(product.slug);

  return {
    title: {absolute:title},
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      images: product.images[0]
        ? [{ url: product.images[0], alt: product.name }]
        : [{url:"/share-card.png",width:1200,height:630,alt:siteConfig.name}],
      type: "website",
      locale: "en_PK",
      siteName: siteConfig.name,
    },
    twitter: {
      card: "summary_large_image",
      images:[product.images[0]||"/share-card.png"],
      title,
      description,
    },
    robots: { index: product.metadata?.editorial?.indexable!==false, follow: true },
  };
}

function renderMarkdownish(text: string) {
  return text.split("\n").map((line, i) => {
    if (line.startsWith("## ")) {
      return (
        <h2 key={i} className="mt-3 text-base font-semibold text-[#2D2A2B]">
          {line.replace(/^## /, "")}
        </h2>
      );
    }
    if (line.startsWith("### ")) {
      return (
        <h3 key={i} className="mt-2 text-sm font-semibold text-[#2D2A2B]">
          {line.replace(/^### /, "")}
        </h3>
      );
    }
    if (line.startsWith("- ")) {
      return (
        <li key={i} className="ml-4 list-disc text-sm text-[#6B5E62]">
          {line.replace(/^- /, "").replace(/\*\*(.*?)\*\*/g, "$1")}
        </li>
      );
    }
    if (!line.trim()) return null;
    return (
      <p key={i} className="text-sm leading-relaxed text-[#6B5E62]">
        {line.replace(/\*\*(.*?)\*\*/g, "$1")}
      </p>
    );
  });
}

export default async function ProductDetailPage({ params, searchParams }: Props) {
  const product = await getProductBySlug((await params).slug);
  if (!product) return redirectLegacy("/products/"+(await params).slug);

  const seoProduct = {
    ...product,
    price: Number(product.price),
    compareAtPrice:
      product.compareAtPrice != null ? Number(product.compareAtPrice) : null,
  };

  const query=await searchParams;
  const selectedShade=product.variants?.find(v=>v.isActive&&v.id===query?.shade);
  const all = await getAllProducts();
  const related = [...complementary(all,[product],[product.slug],3),...all.filter(p=>p.id!==product.id&&p.category?.slug===product.category?.slug&&available(p))].slice(0,4);
  const reviews=(await getProductReviews(product.id)).map(({id,rating,title,body,authorName,imageUrl,createdAt})=>({id,rating,title,body,authorName,imageUrl,createdAt:createdAt.toISOString()}));
  const stats={count:reviews.length,average:reviews.length?reviews.reduce((n,r)=>n+r.rating,0)/reviews.length:0};
  const reviewMarkup=reviews.filter(r=>r.authorName?.trim()&&(r.body?.trim()||r.title?.trim())).slice(0,10).map(r=>({"@type":"Review",author:{"@type":"Person",name:r.authorName!.trim()},datePublished:r.createdAt.slice(0,10),reviewRating:{"@type":"Rating",ratingValue:r.rating,bestRating:5,worstRating:1},...(r.title?{name:r.title}:{}),...(r.body?{reviewBody:r.body}:{})}));
  const reviewSchema={...(stats.count?{aggregateRating:{"@type":"AggregateRating",ratingValue:stats.average,reviewCount:stats.count}}:{}),...(reviewMarkup.length?{review:reviewMarkup}:{})};
  const guidePaths=new Set((await publicGuides()).map(g=>g.slug));
  const advice=collectionAdvice[product.category?.slug||""];
  const answerFirst=buildAnswerFirst(seoProduct),longCopy=buildLongDescription(seoProduct),productUrl=productCanonical(product.slug);
  const checkoutEnabled=process.env.COD_CHECKOUT_ENABLED==="true";
  const selectedVariants=(product.variants||[]).filter(v=>v.isActive);
  const hasVariants=!!product.variants?.length;
  const activeOptions=selectedVariants.map(v=>({name:v.name,price:v.price??Number(product.price),inStock:v.inventory>0&&product.trackInventory!==false}));
  const prices=activeOptions.length?activeOptions.map(v=>v.price):[Number(product.price)];
  const minPrice=Math.min(...prices),maxPrice=Math.max(...prices);
  const money=(n:number)=>"Rs "+n.toLocaleString("en-PK");
  const range=(shipping=0)=>money(minPrice+shipping)+(minPrice!==maxPrice?" – "+money(maxPrice+shipping):"");
  const canOrder=checkoutEnabled&&available(product);
  const faqs=[...(product.metadata?.editorial?.faqs||[]),...buildProductFaqs(seoProduct).filter(f=>f.question==="How many pieces are in the set?"),...(activeOptions.length?[{question:"Which shades or options can I choose?",answer:activeOptions.map(v=>v.name).join(", ")+". Check the availability shown next to each option."}]:[])];
  const schemaImages=(values: (string | null | undefined)[])=>[...new Set(values.flatMap(i=>{if(!i)return [];try{const u=new URL(i,siteConfig.url);return u.protocol==="https:"&&!u.username&&!u.password?[u.href]:[]}catch{return []}}))];
  const images=schemaImages(product.images);
  const offer=(price:number,inventory:number,url:string)=>({"@type":"Offer",price,priceCurrency:"PKR",availability:"https://schema.org/"+(checkoutEnabled&&product.trackInventory!==false&&inventory>0?"InStock":"OutOfStock"),url,seller:{"@type":"Organization",name:siteConfig.name,"@id":siteConfig.url+"/#store"},shippingDetails:merchantShippingDetails,hasMerchantReturnPolicy:merchantReturnPolicy});
  const pack=product.metadata?.discoveryApproved===true?merchantPack(product.metadata.pack):null;
  const baseProduct={...(hasVariants?{}:verifiedIdentity(product.metadata)),name:product.name,description:merchantListingDescription(answerFirst,null,pack),...(images.length?{image:images}:{}),category:product.category?.name};
  const graph: any[] = [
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
        ...(product.category
          ? [
              {
                "@type": "ListItem",
                position: 3,
                name: product.category.name,
                item: `${siteConfig.url}/collections/${product.category.slug}`,
              },
              {
                "@type": "ListItem",
                position: 4,
                name: product.name,
                item: productUrl,
              },
            ]
          : [
              {
                "@type": "ListItem",
                position: 3,
                name: product.name,
                item: productUrl,
              },
            ]),
      ],
    },
    hasVariants&&selectedVariants.length?{"@type":"ProductGroup","@id":productUrl+"#group",...baseProduct,...reviewSchema,productGroupID:product.id,variesBy:["https://schema.org/color"],hasVariant:selectedVariants.map(v=>({"@type":"Product","@id":productUrl+"?shade="+encodeURIComponent(v.id)+"#product",...baseProduct,description:merchantListingDescription(answerFirst,v.name,pack),image:schemaImages([v.imageUrl])[0] ? schemaImages([v.imageUrl]) : undefined,...verifiedIdentity(product.metadata,v.id),name:product.name+" – "+v.name,sku:v.id,color:v.name,url:productUrl+"?shade="+encodeURIComponent(v.id),offers:offer(v.price??Number(product.price),v.inventory,productUrl+"?shade="+encodeURIComponent(v.id))}))}:{"@type":"Product","@id":productUrl+"#product",...baseProduct,sku:product.sku||product.id,url:productUrl,offers:offer(Number(product.price),hasVariants?0:product.inventory,productUrl),...reviewSchema},
    ...(faqs.length?[{
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    }]:[]),

  ];


  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-3 pb-20 sm:px-5 lg:pb-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g,"\\u003c") }}
      />

      <nav className="mb-3 text-xs text-[#6B5E62]" aria-label="Breadcrumb">
        <Link prefetch={false} href="/" className="hover:text-[#792845]">
          Home
        </Link>
        <span className="mx-1">/</span>
        <Link prefetch={false} href="/products" className="hover:text-[#792845]">
          Shop
        </Link>
        {product.category && (
          <>
            <span className="mx-1">/</span>
            <Link prefetch={false}
              href={`/collections/${product.category.slug}`}
              className="hover:text-[#792845]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span className="mx-1">/</span>
        <span className="text-[#2D2A2B]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 items-start gap-3 rounded-[20px] border border-[#EAD2DA] bg-[#FFFDF9] p-3 sm:p-4 md:grid-cols-[minmax(0,380px)_1fr] md:gap-5">
        <ProductGallery key={product.id} productId={product.id} images={product.images} variants={selectedVariants} initialShade={selectedShade?.id} name={product.name} media={product.metadata?.editorial?.media||[]} />

        <div className="flex min-w-0 flex-col justify-start">
          <p className="text-sm uppercase tracking-wider text-[#792845]">
            {product.category?.name}
          </p>
          <div className="flex items-start justify-between gap-2"><h1 className="mt-1 text-2xl font-semibold text-[#2D2A2B] md:text-3xl">
            {product.metadata?.editorial?.heading||product.name}
          </h1><FavouriteButton slug={product.slug} productId={product.id} price={Number(product.price)}/></div>

          <p className="mt-2 text-sm leading-relaxed text-[#2D2A2B]">{answerFirst}</p>{pack&&<details className="mt-2 rounded-lg border border-[#EAD2DA] bg-white p-2" open><summary className="text-sm font-semibold">What is included</summary><ul className="mt-1 space-y-1 text-sm">{pack.items.map((item,i)=><li key={i}>{item.quantity} × {item.name}{item.size?" · "+item.size:""}{item.shade?" · "+item.shade:""}</li>)}</ul>{pack.shadeMode!=="not_applicable"&&<p className="mt-1 text-xs">{pack.shadeMode==="assorted"?"Shades are assorted.":"Shades are fixed."}</p>}</details>}

          <a href="#reviews" className="mt-2 inline-flex w-fit items-center gap-2 text-sm text-[#792845] underline underline-offset-2"><span aria-hidden="true">{stats.count?"★":"☆☆☆☆☆"}</span>{stats.count?stats.average.toFixed(1)+" / 5 · "+stats.count+" reviews":"0 reviews · Share your experience"}</a>

          {!hasVariants&&<div className="mt-2 flex items-center gap-3">
            <span className="text-xl font-semibold text-[#2D2A2B]">
              PKR {Number(selectedShade?.price??product.price).toLocaleString("en-PK")}
            </span>
            
          </div>}

          

          

          
          {!hasVariants&&checkoutEnabled&&product.inventory>0&&<p className="mt-1 text-xs text-[#65535B]">Rs {(Number(product.price)+250).toLocaleString("en-PK")} for one item with standard delivery.</p>}
          <div className="mt-3">
            <AddToCartButton product={product} initialShade={selectedShade?.id} checkoutEnabled={process.env.COD_CHECKOUT_ENABLED==="true"} whatsapp={siteConfig.whatsapp} />
            <ShareProduct name={product.name} slug={product.slug}/>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#EAD2DA] pt-3 text-xs text-[#65535B]">
            <p className="font-medium">{checkoutEnabled?"Cash on delivery · Rs 250 shipping":"Rs 250 standard delivery"}</p>
            <Link prefetch={false} href="/shipping" className="underline">Delivery</Link><Link prefetch={false} href="/returns" className="underline">7-day unused returns</Link>
          </div>


        </div>
      </div>



      <section aria-labelledby="product-facts-heading" className="mt-3 rounded-xl border border-[#EAD2DA] bg-[#FFF8F4] p-3">
        <h2 id="product-facts-heading" className="text-base font-semibold text-[#792845]">Price &amp; ordering at a glance</h2>
        <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          <div><dt className="text-xs text-[#65535B]">Product price</dt><dd className="font-semibold">{range()}</dd></div>
          <div><dt className="text-xs text-[#65535B]">One item with standard delivery</dt><dd className="font-semibold">{range(250)}</dd></div>
          <div><dt className="text-xs text-[#65535B]">Online availability</dt><dd className="font-semibold">{canOrder?"Available to order":checkoutEnabled?"Currently unavailable":"Online ordering unavailable"}</dd></div>
          <div><dt className="text-xs text-[#65535B]">Delivery</dt><dd>Rs 250 per order · Pakistan</dd></div>
        </dl>
        {activeOptions.length>0&&<p className="mt-2 text-xs text-[#65535B]">{activeOptions.length} listed options. Choose a shade above to see its exact price and availability.</p>}
      </section>
      <section className="mt-3 divide-y divide-[#EAD2DA] rounded-xl border border-[#EAD2DA] bg-white px-3">
        <details className="py-3"><summary className="cursor-pointer text-sm font-semibold text-[#792845]">Product details & care</summary><article className="mt-2 space-y-1.5">{renderMarkdownish(longCopy.split("\n\n").filter(x=>x!==answerFirst&&!x.startsWith("Standard delivery is")).join("\n"))}</article></details>
        {faqs.length>0&&<details className="py-3"><summary className="cursor-pointer text-sm font-semibold text-[#792845]">About this product</summary><div className="mt-2 space-y-2">{faqs.map(f=><div key={f.question}><p className="text-sm font-semibold">{f.question}</p><p className="text-sm leading-relaxed text-[#6B5E62]">{f.answer}</p></div>)}</div></details>}
        <details className="py-3"><summary className="cursor-pointer text-sm font-semibold text-[#792845]">Delivery & returns</summary><p className="mt-2 text-sm">TCS delivery Monday to Saturday. Punjab: 1–2 working days; other provinces: 2–4 working days (estimated). Rs 250 per order. Cash on delivery. Unused products may be returned within 7 days, subject to the returns policy. <Link prefetch={false} href="/shipping" className="underline">Delivery details</Link> · <Link prefetch={false} href="/returns" className="underline">Returns policy</Link> · <Link prefetch={false} href="/contact" className="underline">Get help</Link></p></details>
        {advice&&guidePaths.has(advice.guide)&&<Link prefetch={false} href={"/guides/"+advice.guide} className="block py-3 text-sm font-semibold text-[#792845] underline">{advice.label} →</Link>}
        {product.slug.includes("kiko")&&guidePaths.has("kiko-brun-rose-vs-pearly-mauve")&&<Link prefetch={false} href="/guides/kiko-brun-rose-vs-pearly-mauve" className="block py-3 text-sm font-semibold text-[#792845] underline">Compare gloss shades →</Link>}
        {product.slug.includes("rhode")&&guidePaths.has("rhode-lip-tint-vs-peptide-set")&&<Link prefetch={false} href="/guides/rhode-lip-tint-vs-peptide-set" className="block py-3 text-sm font-semibold text-[#792845] underline">Compare lip sets →</Link>}
      </section>
      {!!product.metadata?.editorial?.shadeFacts?.length&&<section className="mt-3 rounded-xl border bg-white p-3"><h2 className="font-semibold">Shade and finish details</h2><dl>{selectedVariants.map(v=>{
       const fact=(product.metadata.editorial.shadeFacts as {id:string;finish:string;notes:string}[]).find(f=>f.id===v.id);
       return fact&&(fact.finish||fact.notes)?<div key={v.id} className="mt-2"><dt className="font-semibold">{v.name}</dt><dd className="text-sm">{[fact.finish,fact.notes].filter(Boolean).join(" · ")}</dd></div>:null;
      })}</dl></section>}
      <ProductSections content={product.metadata?.editorial}/>
      <ReviewsSection key={product.id} productId={product.id} reviews={reviews} stats={stats} />

      {related.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 text-xl font-semibold text-[#2D2A2B]">
            Complete the look
          </h2>
          <p className="mb-3 text-sm text-[#6B5E62]">
            Optional beauty picks to go with your selection.{" "}
            {product.category && (
              <Link prefetch={false}
                href={`/collections/${product.category.slug}`}
                className="text-[#792845] underline"
              >
                View all {product.category.name}
              </Link>
            )}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} productId={p.id}
                name={p.name}
                price={priceRange(p).min} maxPrice={priceRange(p).max} checkoutEnabled={checkoutEnabled}
                compareAtPrice={null}
                imageUrl={p.images[0]}
                href={`/products/${p.slug}`}
                inventory={available(p)?p.inventory:0}
              />
            ))}
          </div>
        </section>
      )}

      <RecentlyViewed current={product.slug}/>
    </main>
  );
}
