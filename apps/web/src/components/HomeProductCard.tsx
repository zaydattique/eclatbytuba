import {responsiveImage} from "@/lib/responsive-image";
import {available,priceRange} from "@/lib/shop-discovery";
import type {Product} from "@/lib/products";

// The full card is crawlable HTML. The single homepage controller supplies
// enhancement for favourites, bag badges and Quick Shop.
export function HomeProductCard({product:p,checkoutEnabled=true}:{product:Product;checkoutEnabled?:boolean}){
  const title=p.name.replace(/\s*\(100% Original\)\s*Imported/gi,"").replace(/\b100%\s+original\b/gi,"").trim();
  const {min:price,max}=priceRange(p),inStock=checkoutEnabled&&available(p),image=p.images[0],href="/products/"+p.slug;
  return <article data-home-card data-slug={p.slug} data-product-id={p.id} data-price={price} data-available={String(inStock)} data-checkout-enabled={String(checkoutEnabled)} className="relative flex h-full min-w-0 flex-col rounded-[14px] border border-[#EAD2DA] bg-white p-1 sm:p-1.5">
    <a href={href} data-home-action="product" className="eclat-tap group flex flex-1 flex-col">
      <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-[13px] bg-[#FFF3F5]">
        <svg aria-hidden="true" viewBox="0 0 80 80" className="absolute inset-[25%] h-[50%] w-[50%]" fill="none" stroke="#A23C61" strokeWidth="1.8"><path d="M16 27h48l-5 43H21Z" fill="#F8DCE4"/><path d="M29 27v-7a11 11 0 0 1 22 0v7"/><path d="M40 42c-10-9-18 3 0 15 18-12 10-24 0-15Z" fill="#C45C7A" stroke="none"/></svg>
        {image&&<img data-home-image src={responsiveImage(image,320)} srcSet={responsiveImage(image,320)!==image?[160,240,320,480,640].map(w=>responsiveImage(image,w)+" "+w+"w").join(", "):undefined} sizes="(max-width: 899px) 46vw, (max-width: 1279px) 28vw, 240px" alt="" width={480} height={480} loading="lazy" decoding="async" className="relative h-full w-full bg-[#FFF3F5] object-contain transition-transform duration-200 group-hover:scale-[1.025] motion-reduce:transition-none"/>}
        <span data-home-photo hidden={!!image} className="absolute top-2 left-2 max-w-[70%] rounded-md bg-white px-1.5 py-1 text-[10px] text-[#65535B]">Photo unavailable</span><span data-home-stock hidden={inStock} className="absolute bottom-1.5 left-1.5 rounded-full bg-white px-2 py-1 text-xs font-semibold text-[#792845]">{inStock?"":checkoutEnabled?"Out of stock":"Online ordering paused"}</span>
      </div>
      <div className="flex flex-1 flex-col px-1 pb-0.5 pt-1.5"><h3 className="line-clamp-2 min-h-10 text-[13px] font-semibold leading-5 text-[#402635] sm:text-sm">{title}</h3><p className="mt-auto min-h-7 pt-1 text-sm font-bold text-[#650D30] sm:text-base">{max>price?"From ":""}Rs {price.toLocaleString("en-PK")}</p></div>
    </a>
    <a href={href} data-home-action="quick" aria-label={"Quick shop "+title} className="eclat-tap mt-1 flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border border-[#EAC5D2] bg-[#FFF8F6] px-1 text-xs font-semibold text-[#792845] hover:bg-[#FBE3EB]">{inStock?"Quick shop":"View options"} <span aria-hidden="true">+</span></a>
    <button type="button" data-home-action="heart" data-home-heart disabled aria-label="Save to favourites" aria-pressed="false" className="eclat-tap absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full border border-[#EAD2DA] bg-white text-[#792845] shadow-sm"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#A23C61" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 20 4.7 12.6C.2 7.8 6.6 2 12 8c5.4-6 11.8-.2 7.3 4.6Z"/></svg></button>
  </article>
}
