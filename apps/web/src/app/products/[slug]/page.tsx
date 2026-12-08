import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, getAllProducts } from "@/lib/products";
import { getReviewStats } from "@eclat/db";
import { AddToCartButton } from "./AddToCartButton";
import { ProductGallery } from "./ProductGallery";
import { ProductAccordions } from "./ProductAccordions";
import { ReviewsSection } from "./ReviewsSection";
import {ProductCard,FavouriteButton} from "@/components/StoreProductCard";
import { siteConfig } from "@eclat/config";
import {
  buildSeoTitle,
  buildSeoDescription,
  buildAnswerFirst,
  buildLongDescription,
  buildProductFaqs,
  productCanonical,
} from "@/lib/seo";
import type { Metadata } from "next";

interface Props {
  params: { slug: string }; searchParams?: { shade?: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return { title: "Product" };
  const seoProduct = {
    ...product,
    price: Number(product.price),
    compareAtPrice:
      product.compareAtPrice != null ? Number(product.compareAtPrice) : null,
  };
  const title = buildSeoTitle(seoProduct);
  const description = buildSeoDescription(seoProduct);
  const canonical = productCanonical(product.slug);

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      images: product.images[0]
        ? [{ url: product.images[0], alt: product.name }]
        : undefined,
      type: "website",
      locale: "en_PK",
      siteName: siteConfig.name,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    robots: { index: true, follow: true },
  };
}

function renderMarkdownish(text: string) {
  return text.split("\n").map((line, i) => {
    if (line.startsWith("## ")) {
      return (
        <h2 key={i} className="mt-8 text-xl font-semibold text-[#2D2A2B]">
          {line.replace(/^## /, "")}
        </h2>
      );
    }
    if (line.startsWith("### ")) {
      return (
        <h3 key={i} className="mt-6 text-base font-semibold text-[#2D2A2B]">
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
    if (!line.trim()) return <br key={i} />;
    return (
      <p key={i} className="mt-2 text-sm leading-relaxed text-[#6B5E62]">
        {line.replace(/\*\*(.*?)\*\*/g, "$1")}
      </p>
    );
  });
}

export default async function ProductDetailPage({ params, searchParams }: Props) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();

  const seoProduct = {
    ...product,
    price: Number(product.price),
    compareAtPrice:
      product.compareAtPrice != null ? Number(product.compareAtPrice) : null,
  };

  const selectedShade=product.variants?.find(v=>v.isActive&&v.id===searchParams?.shade);
  const all = await getAllProducts(product.category?.slug);
  const related = all.filter((p) => p.id !== product.id).slice(0, 4);
  const stats = await getReviewStats(product.id);
  const answerFirst=buildAnswerFirst(seoProduct),longCopy=buildLongDescription(seoProduct),faqs=buildProductFaqs(seoProduct),productUrl=productCanonical(product.slug);
  const checkoutEnabled=process.env.COD_CHECKOUT_ENABLED==="true";
  const selectedVariants=(product.variants||[]).filter(v=>v.isActive);
  const images=product.images.filter(i=>!!i).map(i=>new URL(i,siteConfig.url).toString());
  const offer=(price:number,inventory:number,url:string)=>({"@type":"Offer",price,priceCurrency:"PKR",availability:"https://schema.org/"+(checkoutEnabled&&inventory>0?"InStock":"OutOfStock"),url,seller:{"@type":"Organization",name:siteConfig.name},shippingDetails:{"@type":"OfferShippingDetails",shippingRate:{"@type":"MonetaryAmount",value:250,currency:"PKR"},shippingDestination:{"@type":"DefinedRegion",addressCountry:"PK"}}});
  const baseProduct={...(typeof product.metadata?.brand==="string"&&product.metadata?.discoveryApproved===true?{brand:{"@type":"Brand",name:product.metadata.brand}}:{}),name:product.name,description:answerFirst,...(images.length?{image:images}:{}),category:product.category?.name};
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
    selectedVariants.length?{"@type":"ProductGroup","@id":productUrl+"#group",...baseProduct,productGroupID:product.id,variesBy:["https://schema.org/color"],hasVariant:selectedVariants.map(v=>({"@type":"Product",...baseProduct,name:product.name+" – "+v.name,sku:v.id,color:v.name,url:productUrl+"?shade="+encodeURIComponent(v.id),...(v.imageUrl?{image:[new URL(v.imageUrl,siteConfig.url).toString()]}:{}),offers:offer(v.price??Number(product.price),v.inventory,productUrl+"?shade="+encodeURIComponent(v.id))}))}:{"@type":"Product",...baseProduct,sku:product.id,url:productUrl,offers:offer(Number(product.price),product.inventory,productUrl),...(stats.count>0?{aggregateRating:{"@type":"AggregateRating",ratingValue:stats.average,reviewCount:stats.count}}:{})},
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
    {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
      description: siteConfig.description,
    },
  ];


  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  return (
    <main className="mx-auto max-w-6xl px-3 py-6 pb-24 sm:px-6 sm:py-10 lg:pb-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g,"\\u003c") }}
      />

      <nav className="mb-6 text-xs text-[#6B5E62]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[#C45C7A]">
          Home
        </Link>
        <span className="mx-1">/</span>
        <Link href="/products" className="hover:text-[#C45C7A]">
          Shop
        </Link>
        {product.category && (
          <>
            <span className="mx-1">/</span>
            <Link
              href={`/collections/${product.category.slug}`}
              className="hover:text-[#C45C7A]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span className="mx-1">/</span>
        <span className="text-[#2D2A2B]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-6 rounded-[28px] border border-[#EAD2DA] bg-[#FFFDF9] p-4 sm:p-7 lg:grid-cols-2 lg:gap-10">
        <ProductGallery images={[...new Set([...(selectedShade?.imageUrl?[selectedShade.imageUrl]:[]),...product.images])]} name={product.name} />

        <div className="flex flex-col justify-center">
          <p className="text-sm uppercase tracking-wider text-[#C45C7A]">
            {product.category?.name}
          </p>
          <div className="flex items-start justify-between gap-2"><h1 className="mt-2 text-3xl font-semibold text-[#2D2A2B] md:text-4xl">
            {product.name}
          </h1><FavouriteButton slug={product.slug} productId={product.id} price={Number(product.price)}/></div>

          <p className="mt-3 text-sm leading-relaxed text-[#2D2A2B]">{answerFirst}</p>

          {stats.count > 0 && (
            <p className="mt-2 text-sm text-[#6B5E62]">
              <span className="text-[#F5A623]">★</span> {stats.average.toFixed(1)}{" "}
              ({stats.count} verified reviews)
            </p>
          )}

          <div className="mt-4 flex items-center gap-3">
            <span className="text-xl font-semibold text-[#2D2A2B]">
              PKR {Number(selectedShade?.price??product.price).toLocaleString("en-PK")}
            </span>
            
          </div>

          

          

          {selectedShade&&<p className="mt-2 text-sm font-semibold text-[#792845]">Selected shade: {selectedShade.name}</p>}
          <div className="mt-6">
            <AddToCartButton product={product} initialShade={typeof searchParams?.shade==="string"?searchParams.shade:undefined} checkoutEnabled={process.env.COD_CHECKOUT_ENABLED==="true"} whatsapp={siteConfig.whatsapp} />
          </div>

          <div className="mt-5 rounded-[16px] border border-[#F0D6E0] bg-[#FFF0F5] p-4 text-sm text-[#2D2A2B]">
            <p className="font-medium">COD · Shipping Rs 250 · All Pakistan</p>
            {!selectedVariants.length&&<p className="mt-1 text-sm">One item delivered: Rs {(Number(product.price)+250).toLocaleString("en-PK")}</p>}
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#792845]">{["lahore","karachi","islamabad"].map(city=><Link key={city} href={"/delivery/"+city} className="capitalize underline">{city} delivery</Link>)}</div>
            <p className="mt-1 text-[#6B5E62]">Returns subject to our policy</p>
            <Link href="/returns" className="mt-1 inline-block text-[#792845] underline">Returns information</Link>
          </div>

          <ProductAccordions
            description={answerFirst}
          />
        </div>
      </div>



      <details className="mt-8 rounded-2xl border border-[#EAD2DA] bg-white p-4"><summary className="cursor-pointer font-semibold text-[#792845]">Product details & care</summary><article className="prose-sm mt-3 max-w-3xl">
        {renderMarkdownish(longCopy)}
      </article></details>

      <section className="mt-6 max-w-3xl" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-2xl font-semibold text-[#2D2A2B]">
          Frequently asked questions
        </h2>
        <div className="mt-6 space-y-4">
          {faqs.map((f) => (
            <details
              key={f.question}
              className="rounded-[16px] border border-[#F0D6E0] bg-white p-4"
            >
              <summary className="cursor-pointer text-sm font-semibold text-[#2D2A2B]">
                {f.question}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[#6B5E62]">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-[#EAD2DA] bg-white p-5"><h2 className="text-lg font-semibold">A little reading before you choose</h2><div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-[#792845]"><Link href={product.slug.includes("rhode")?"/guides/rhode-lip-peptide-pakistan":product.slug.includes("kiko")?"/guides/kiko-3d-hydra-pakistan":product.slug.includes("everyday-glam")?"/guides/everyday-glam-kit":"/guides"}>Beauty guides →</Link>{product.slug.includes("kiko")&&<Link href="/guides/kiko-brun-rose-vs-pearly-mauve">Compare gloss shades →</Link>}{product.slug.includes("rhode")&&<Link href="/guides/rhode-lip-tint-vs-peptide-set">Compare lip sets →</Link>}<Link href="/delivery">Delivery by city →</Link><Link href="/shipping">Delivery details →</Link><Link href="/returns">Returns →</Link><Link href="/contact">Ask us a question →</Link></div></section>
      {selectedVariants.length>0&&<section className="mt-6 rounded-2xl border border-[#EAD2DA] bg-white p-4"><h2 className="text-lg font-semibold">Shop by shade</h2><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{selectedVariants.map(v=><Link key={v.id} href={productUrl+"?shade="+encodeURIComponent(v.id)} className="rounded-xl border p-3 text-sm"><strong>{v.name}</strong><span className="mt-1 block">Rs {Number(v.price??product.price).toLocaleString("en-PK")}</span><span className="text-xs">{checkoutEnabled&&v.inventory>0?"Available to order":v.inventory<=0?"Out of stock":"View shade"}</span></Link>)}</div></section>}
      <ReviewsSection productId={product.id} />

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-semibold text-[#2D2A2B]">
            Complete the look
          </h2>
          <p className="mb-8 text-sm text-[#6B5E62]">
            Related {product.category?.name || "products"} — also COD · Rs 250
            shipping.{" "}
            {product.category && (
              <Link
                href={`/collections/${product.category.slug}`}
                className="text-[#C45C7A] underline"
              >
                View all {product.category.name}
              </Link>
            )}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} productId={p.id}
                name={p.name}
                price={p.price}
                compareAtPrice={null}
                imageUrl={p.images[0]}
                href={`/products/${p.slug}`}
                inventory={p.inventory}
              />
            ))}
          </div>
        </section>
      )}

      <p className="mt-6 text-xs text-[#6B5E62]">
        Shopping information:
        · {siteConfig.name} ·{" "}
        <Link href="/shipping" className="underline hover:text-[#C45C7A]">
          Shipping & COD
        </Link>{" "}
        ·{" "}
        <Link href="/returns" className="underline hover:text-[#C45C7A]">
          Returns
        </Link>
      </p>
    </main>
  );
}
