"use client";
import Link from "next/link";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {usePathname} from "next/navigation";
import {useCart} from "@/context/CartContext";
import {useWishlist} from "@/context/WishlistContext";
import {responsiveImage} from "@/lib/responsive-image";
import {available,lowestPrice} from "@/lib/shop-discovery";
import type {Product} from "@/lib/products";
import dynamic from "next/dynamic";
import {BeautyLoading} from "./BeautyLoading";
const AddToCartButton=dynamic(()=>import("@/app/products/[slug]/AddToCartButton").then(m=>m.AddToCartButton),{ssr:false,loading:()=> <BeautyLoading label="Opening purchase options…"/>});
import {BeautyPostcard} from "./BeautyPostcard";
import {ShareProduct} from "./ShareProduct";
import {trackEvent} from "./AnalyticsBeacon";
import {HeartIcon} from "./StoreProductCard";
import {Bow,BeautyArt,collections} from "./BeautyArt";

type Panel="menu"|"bag"|"wishlist"|"search"|"quick";
type SavedProduct=Product;
const money=(n:number)=>"Rs "+n.toLocaleString("en-PK");
const iconClass="eclat-tap relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#792845] hover:bg-[#FBE3EB]";
export function BrandWordmark(){return <span data-brand-wordmark="true" className="inline-flex shrink-0 items-center gap-1.5 text-[#792845]"><Bow className="w-8 shrink-0"/><span className="text-center leading-none"><span className="block text-[19px] font-extrabold tracking-[.12em] sm:text-[23px]">ÉCLAT</span><span className="mt-1 block text-[9px] font-bold tracking-[.25em]">BY TUBA</span></span></span>}
function SearchForm({close}:{close?:()=>void}){return <form action="/products" onSubmit={close} className="flex min-w-0 items-center gap-1 rounded-full border border-[#EAD2DA] bg-white px-3"><input name="q" aria-label="Search entire store" placeholder="Search entire store..." className="min-w-0 flex-1 bg-transparent py-2.5 text-sm"/><button aria-label="Search" className="grid h-11 w-8 shrink-0 place-items-center text-[#792845]"><SearchIcon/></button></form>}
function SearchIcon(){return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>}
export function Header({announcement,logoUrl,navLabels,checkoutEnabled}:{announcement:string;logoUrl:string;navLabels:{shop:string;collections:string;guides:string};checkoutEnabled:boolean}){
  const {items,totalItems,subtotal,updateQuantity,removeItem,addItem}=useCart();
  const {slugs,toggle,ready}=useWishlist();
  const [panel,setPanel]=useState<Panel|null>(null);
  const [saved,setSaved]=useState<SavedProduct[]>([]);
  const [recommendations,setRecommendations]=useState<Product[]>([]);
  const [quickSlug,setQuickSlug]=useState("");
  const [quick,setQuick]=useState<Product|null>(null);
  const [quickImage,setQuickImage]=useState<string|null>(null);
  const [quickShade,setQuickShade]=useState("");
  const initialQuickShade=useRef("");
  const [quickError,setQuickError]=useState(false);
  const bagKey=[...new Set(items.map(i=>i.slug))].join(",");
  const savedKey=slugs.join(",");
  const openQuick=(slug:string,shade="")=>{initialQuickShade.current=shade;setQuick(null);setQuickImage(null);setQuickError(false);setQuickShade(shade);setQuickSlug(slug);setPanel("quick")};
  function moveToBag(p:Product){if(!checkoutEnabled||!available(p))return;if(p.variants?.length||p.metadata?.variants?.length){openQuick(p.slug);return}const count=items.filter(i=>i.productId===p.id).reduce((n,i)=>n+i.quantity,0);if(count>=Math.min(p.inventory,20)){setPanel("bag");return}addItem({productId:p.id,slug:p.slug,name:p.name,price:Number(p.price),imageUrl:p.images[0]||null,quantity:1});try{trackEvent("add_to_cart",{productId:p.id,value:Number(p.price),currency:"PKR",quantity:1})}catch{}setPanel("bag")}

  const [savedState,setSavedState]=useState<"loading"|"ready"|"error">("loading");
  const dialog=useRef<HTMLDialogElement>(null);
  const pathname=usePathname();
  const [logoFailed,setLogoFailed]=useState(false);
  const closingTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const finishClose=()=>{const el=dialog.current;if(el){delete el.dataset.closing;if(el.open)el.close()}setPanel(null)};
  const close=()=>{const el=dialog.current;if(!el?.open||el.dataset.closing)return;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){finishClose();return}el.dataset.closing="true";closingTimer.current=setTimeout(finishClose,190)};
  useEffect(()=>()=>{if(closingTimer.current)clearTimeout(closingTimer.current)},[]);
  useLayoutEffect(()=>{
    if(!panel||!dialog.current)return;
    const el=dialog.current,root=document.documentElement;
    const before=root.style.overflow;
    const left=window.scrollX,top=window.scrollY;
    root.style.overflow="hidden";
    if(!el.open)el.showModal();
    el.querySelector<HTMLButtonElement>('[aria-label="Close panel"]')?.focus({preventScroll:true});
    window.scrollTo({left,top,behavior:"instant"});
    const frame=requestAnimationFrame(()=>window.scrollTo({left,top,behavior:"instant"}));
    return()=>{cancelAnimationFrame(frame);root.style.overflow=before};
  },[panel]);
  useEffect(()=>{dialog.current?.close()},[pathname]);
  useEffect(()=>{if(panel!=="wishlist")return;const controller=new AbortController();setSavedState("loading");fetch("/api/shopping?items="+encodeURIComponent(savedKey),{signal:controller.signal,cache:"no-store"}).then(async res=>{if(!res.ok)throw Error("Unavailable");const data=await res.json();if(!Array.isArray(data.products))throw Error("Unavailable");setSaved(data.products);setSavedState("ready")}).catch(()=>{if(!controller.signal.aborted)setSavedState("error")});return()=>controller.abort()},[panel,savedKey]);
  useEffect(()=>{setRecommendations([]);if(panel!=="bag"||!bagKey)return;const c=new AbortController();fetch("/api/shopping?recommend=1&items="+encodeURIComponent(bagKey),{signal:c.signal,cache:"no-store"}).then(async r=>{if(r.ok){const d=await r.json();if(!c.signal.aborted&&Array.isArray(d.recommendations))setRecommendations(d.recommendations)}}).catch(()=>{});return()=>c.abort()},[panel,bagKey]);
  useEffect(()=>{if(panel!=="quick"||!quickSlug)return;const c=new AbortController();fetch("/api/shopping?slug="+encodeURIComponent(quickSlug),{signal:c.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const d=await r.json();if(!c.signal.aborted){setQuick(d.product);const selected=d.product.variants?.find((v:{id:string;isActive:boolean;imageUrl:string|null})=>v.id===initialQuickShade.current&&v.isActive);setQuickShade(selected?.id||"");setQuickImage(selected?selected.imageUrl||null:d.product.images[0]||null)}}).catch(()=>{if(!c.signal.aborted)setQuickError(true)});return()=>c.abort()},[panel,quickSlug]);
  useEffect(()=>{const listener=(e:Event)=>{const d=(e as CustomEvent).detail;if(panel==="quick"&&d?.compact&&d.productId===quick?.id){setQuickImage(d.image||null);setQuickShade(d.shadeId||"")}};window.addEventListener("eclat-shade-selection",listener);return()=>window.removeEventListener("eclat-shade-selection",listener)},[panel,quick?.id]);
  useEffect(()=>{const listener=(e:Event)=>{const detail=(e as CustomEvent).detail;if(detail==="bag")setPanel("bag");else if(detail==="wishlist")setPanel("wishlist");else if(detail?.kind==="quick"&&typeof detail.slug==="string")openQuick(detail.slug,typeof detail.variantId==="string"?detail.variantId:"")};window.addEventListener("eclat-open-panel",listener);return()=>window.removeEventListener("eclat-open-panel",listener)},[]);
  const links=[["/products",navLabels.shop],["/collections",navLabels.collections],["/products/rhode-lip-tint","Rhode"],["/products/kiko-3d-hydra-lipgloss","Kiko"],["/guides",navLabels.guides],["/track","Track order"],["/contact","Help"],["/about","About us"]];
  const logo=logoUrl&&logoUrl!=="/brand-logo.webp"&&!logoFailed?<img src={logoUrl} onError={()=>setLogoFailed(true)} alt="Éclat by Tuba" className="h-10 w-28 object-contain" width={112} height={40}/>:<BrandWordmark/>;
  const titles={menu:"Find your favourites",bag:"Your beauty bag",wishlist:"Saved with love",search:"Find your shade",quick:"Quick shop"};
  return <header className="sticky top-0 z-50 border-b border-[#EAD2DA] bg-[#FFFDF9] shadow-sm">
    <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
    <div className="bg-[#792845] px-2 py-1 text-center text-[10px] font-medium text-white sm:text-xs">{announcement}</div>
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-1 px-2 py-1 sm:gap-3 sm:px-5">
      <button type="button" aria-label="Open shopping menu" aria-expanded={panel==="menu"} aria-haspopup="dialog" className={iconClass+" lg:hidden"} onClick={()=>setPanel("menu")}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6h16M4 12h16M4 18h12"/></svg></button>
      <Link prefetch={false} href="/" className="shrink-0" aria-label="Éclat by Tuba home">{logo}</Link>
      <nav aria-label="Main navigation" className="hidden items-center gap-3 text-sm font-semibold text-[#650D30] lg:flex xl:gap-5">
        {links.slice(0,4).map(([href,label])=><Link prefetch={false} key={href} href={href} aria-current={pathname===href?"page":undefined} className="rounded-lg px-1 py-2 hover:bg-[#FBE3EB]">{label}</Link>)}
        <button className="rounded-lg px-1 py-2 hover:bg-[#FBE3EB]" onClick={()=>setPanel("menu")} aria-expanded={panel==="menu"} aria-haspopup="dialog">More <span aria-hidden="true">⌄</span></button>
      </nav>
      <div className="hidden w-full max-w-[245px] xl:block"><SearchForm/></div>
      <div className="flex shrink-0 items-center">
        <button type="button" aria-label="Open search" aria-haspopup="dialog" className={iconClass+" xl:hidden"} onClick={()=>setPanel("search")}><SearchIcon/></button>
        <button type="button" aria-label={`Favourites, ${slugs.length} items`} aria-haspopup="dialog" className={iconClass} onClick={()=>setPanel("wishlist")}><HeartIcon filled={slugs.length>0}/></button>
        <button type="button" aria-label={`Shopping bag, ${totalItems} items`} aria-haspopup="dialog" className={iconClass} onClick={()=>setPanel("bag")}><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 8h16l-1 13H5L4 8Zm4 0V6a4 4 0 0 1 8 0v2"/><path d="M12 13c-3-3-6 1 0 5 6-4 3-8 0-5Z" fill="#E2A2B4" stroke="none"/></svg>{totalItems>0&&<span className="absolute right-0 top-0 min-w-5 rounded-full bg-[#792845] px-1 text-center text-[10px] leading-5 text-white">{totalItems}</span>}</button>
      </div>
    </div>
    {pathname!=="/"&&pathname!=="/checkout"&&pathname!=="/cart"&&<nav aria-label="Makeup categories" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-[#F2E4E8] px-2 py-0.5 lg:justify-center">{collections.map(([slug,name])=><Link prefetch={false} key={slug} href={"/collections/"+slug} className="shrink-0 rounded-full px-3 py-2 text-xs font-medium text-[#650D30] hover:bg-[#F8DCE4]">{name}</Link>)}</nav>}
    <dialog ref={dialog} aria-labelledby="shopping-panel-title" className={`eclat-drawer ${panel==="menu"?"eclat-drawer-left":""}`} onCancel={e=>{e.preventDefault();close()}} onClose={()=>{if(closingTimer.current)clearTimeout(closingTimer.current);if(dialog.current)delete dialog.current.dataset.closing;setPanel(null)}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
      {panel&&<div className="flex h-full min-h-0 flex-col bg-[#FFFDF9]">
        <div className="flex items-center justify-between border-b border-[#EAD2DA] p-3"><div className="flex items-center gap-2"><Bow className="w-9"/><h2 id="shopping-panel-title" className="text-lg font-semibold text-[#792845]">{panel==="quick"&&quick?quick.name:titles[panel]}</h2></div><button type="button" aria-label="Close panel" className={iconClass} onClick={close}><span aria-hidden="true" className="text-2xl">×</span></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
          {(panel==="menu"||panel==="search")&&<SearchForm close={close}/>}
          {panel==="menu"&&<><div className="mt-3 grid grid-cols-2 gap-2">{collections.map(([slug,name])=><Link prefetch={false} onClick={close} key={slug} href={"/collections/"+slug} className="flex items-center gap-2 rounded-xl border border-[#EAD2DA] bg-[#FFF5F6] p-2 text-sm font-semibold text-[#650D30]"><BeautyArt kind={slug} className="w-10 shrink-0"/>{name}</Link>)}</div><nav aria-label="All shopping links" className="mt-3 grid grid-cols-2 gap-1 border-t border-[#EAD2DA] pt-2">{links.map(([href,label])=><Link prefetch={false} key={href} href={href} onClick={close} className="rounded-xl px-3 py-3 text-sm hover:bg-[#FBE3EB]">{label}</Link>)}</nav></>}
          {panel==="bag"&&(items.length?items.map(i=><div key={i.id} className="flex gap-3 border-b border-[#EAD2DA] py-3"><Link prefetch={false} onClick={close} href={"/products/"+i.slug+(i.variantId?"?shade="+encodeURIComponent(i.variantId):"")} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#FFF0F5]">{i.imageUrl&&<img src={responsiveImage(i.imageUrl,200)} alt={i.name} className="h-full w-full object-contain"/>}</Link><div className="min-w-0 flex-1"><Link prefetch={false} onClick={close} href={"/products/"+i.slug+(i.variantId?"?shade="+encodeURIComponent(i.variantId):"")} className="text-sm font-semibold">{i.name}</Link><p className="text-sm text-[#792845]">{money(i.price*i.quantity)}</p><div className="flex flex-wrap items-center gap-1"><button aria-label={"Decrease "+i.name} onClick={()=>updateQuantity(i.id,i.quantity-1)} className="h-10 w-10 rounded-full border">−</button><span className="px-1 text-sm">{i.quantity}</span><button aria-label={"Increase "+i.name} disabled={i.quantity>=20} onClick={()=>updateQuantity(i.id,i.quantity+1)} className="h-10 w-10 rounded-full border disabled:opacity-50">+</button><button onClick={()=>removeItem(i.id)} className="ml-1 min-h-10 text-xs underline">Remove</button></div></div></div>):<div className="py-8 text-center"><BeautyArt className="mx-auto w-28"/><p className="mt-2 text-sm">Your bag is waiting for something lovely.</p></div>)}
          {panel==="wishlist"&&(!ready||savedState==="loading"?<BeautyLoading label="Opening your favourites…"/>:savedState==="error"?<p role="alert" className="p-3 text-sm">Could not load favourites. <Link prefetch={false} onClick={close} href="/wishlist" className="underline">Open full list</Link></p>:slugs.length?slugs.map(slug=>{const p=saved.find(x=>x.slug===slug);if(!p)return <div key={slug} className="flex items-center justify-between border-b py-3 text-sm"><span>Item unavailable</span><button onClick={()=>toggle(slug,"",0)} className="underline">Remove</button></div>;return <div key={slug} className="flex items-center gap-3 border-b border-[#EAD2DA] py-3"><Link prefetch={false} onClick={close} href={"/products/"+slug} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#FFF0F5]">{p.images?.[0]&&<img src={responsiveImage(p.images[0],200)} alt={p.name} className="h-full w-full object-contain"/>}</Link><div className="min-w-0 flex-1"><Link prefetch={false} onClick={close} href={"/products/"+slug} className="text-sm font-semibold">{p.name.replace(/\s*\(100% Original\)\s*Imported/gi,"").replace(/\b100%\s+original\b/gi,"").trim()}</Link><p className="text-sm text-[#792845]">{p.variants?.length?"From ":""}{money(lowestPrice(p))}</p>{checkoutEnabled&&available(p)?<button type="button" onClick={()=>moveToBag(p)} className="mt-1 min-h-11 rounded-full border border-[#EAC5D2] bg-[#FFF0F5] px-3 text-xs font-semibold text-[#792845]">{p.variants?.length?"Choose shade":"Add to bag"}</button>:<Link prefetch={false} onClick={close} href={"/products/"+slug} className="text-xs underline">{available(p)?"View product":"Currently unavailable"}</Link>}</div><button aria-label={"Remove "+p.name} onClick={()=>toggle(slug,p.id,Number(p.price))} className={iconClass}><HeartIcon filled/></button></div>}):<div className="py-8 text-center"><BeautyArt className="mx-auto w-28"/><p className="mt-2 text-sm">Save the makeup you love.</p></div>)}
          {panel==="quick"&&(quickError?<div role="alert" className="p-3 text-sm">This selection could not be loaded. <Link prefetch={false} onClick={close} href={"/products/"+quickSlug} className="underline">Open product page</Link></div>:!quick?<BeautyLoading label="Opening your beauty find…"/>:<div key={quick.id} className="space-y-3"><div className="mx-auto flex aspect-square max-h-52 w-full items-center justify-center overflow-hidden rounded-2xl bg-[#FFF0F5]">{quickImage?<img src={responsiveImage(quickImage,480)} onError={()=>setQuickImage(null)} alt={quick.name+(quickShade?" — "+(quick.variants?.find(v=>v.id===quickShade)?.name||"selected shade"):"")} className="h-full w-full object-contain"/>:<div className="text-center text-xs text-[#65535B]"><BeautyArt className="mx-auto w-20"/><p>{quickShade?"Shade photo unavailable":"Product photo unavailable"}</p></div>}</div><div>{!quick.variants?.length&&!quick.metadata?.variants?.length&&<p className="mt-1 text-base font-bold text-[#792845]">{money(lowestPrice(quick))}</p>}<p className="mt-1 line-clamp-3 text-sm leading-relaxed text-[#65535B]">{quick.description}</p></div><AddToCartButton product={quick} initialShade={quickShade} checkoutEnabled={checkoutEnabled} compact/><div className="flex flex-wrap items-center gap-2"><ShareProduct name={quick.name} slug={quick.slug} shade={quickShade}/><Link prefetch={false} onClick={close} href={"/products/"+quick.slug+(quickShade?"?shade="+encodeURIComponent(quickShade):"")} className="min-h-11 py-3 text-xs font-semibold underline">Full product details</Link></div></div>)}
          {panel==="bag"&&checkoutEnabled&&recommendations.length>0&&<section className="mt-3 rounded-2xl border border-[#EAC5D2] bg-[#FFF5F6] p-2"><h3 className="text-sm font-semibold text-[#792845]">A little finishing touch</h3><p className="mt-1 text-xs text-[#65535B]">Optional picks to complement your bag.</p>{recommendations.map(p=><div key={p.id} className="mt-2 flex items-center gap-2 border-t border-[#EAC5D2] pt-2">{p.images[0]&&<img src={responsiveImage(p.images[0],160)} alt="" className="h-12 w-12 shrink-0 rounded-lg object-contain"/>}<div className="min-w-0 flex-1"><p className="line-clamp-2 text-xs font-semibold">{p.name}</p><p className="text-xs">{money(lowestPrice(p))}</p></div><button type="button" onClick={()=>openQuick(p.slug)} className="min-h-11 rounded-full border bg-white px-2 text-xs font-semibold text-[#792845]">Quick shop</button></div>)}</section>}
          {panel==="wishlist"&&savedState==="ready"&&slugs.some(s=>saved.some(p=>p.slug===s))&&<div className="mt-3"><BeautyPostcard url={"/products?selection="+encodeURIComponent(slugs.filter(s=>saved.some(p=>p.slug===s)).slice(0,12).join(","))}/></div>}
        </div>
        {(panel==="bag"||panel==="wishlist")&&<div className="space-y-2 border-t border-[#EAD2DA] bg-[#FFF5F6] p-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">{panel==="bag"&&items.length>0&&<><div className="flex justify-between text-sm font-semibold"><span>Subtotal</span><span>{money(subtotal)}</span></div><p className="text-xs">Delivery Rs 250 · Cash on delivery</p><p className="text-xs text-[#65535B]">Estimated total, confirmed at checkout.</p><Link prefetch={false} href={checkoutEnabled?"/checkout":"/cart"} onClick={close} className="block rounded-full bg-[#792845] py-3 text-center text-sm font-semibold text-white">{checkoutEnabled?"Checkout · "+money(subtotal+250):"View shopping bag"}</Link></>}<Link prefetch={false} href={panel==="bag"?"/cart":"/wishlist"} onClick={close} className="block text-center text-xs font-semibold underline">View full {panel==="bag"?"bag":"favourites"}</Link><button onClick={close} className="block min-h-11 w-full text-sm font-semibold text-[#792845]">Continue shopping</button></div>}
      </div>}
    </dialog>
  </header>
}