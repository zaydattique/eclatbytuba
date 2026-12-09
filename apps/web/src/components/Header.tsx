"use client";
import Link from "next/link";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {usePathname} from "next/navigation";
import {useCart} from "@/context/CartContext";
import {useWishlist} from "@/context/WishlistContext";
import {HeartIcon} from "./StoreProductCard";
import {Bow,BeautyArt,collections} from "./BeautyArt";

type Panel="menu"|"bag"|"wishlist"|"search";
type SavedProduct={id:string;slug:string;name:string;price:number|string;images:string[];inventory:number};
const money=(n:number)=>"Rs "+n.toLocaleString("en-PK");
const iconClass="eclat-tap relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#792845] hover:bg-[#FBE3EB]";
export function BrandWordmark(){return <span className="inline-flex items-center gap-1.5 text-[#792845]" data-brand-wordmark="true"><Bow className="h-7 w-8 shrink-0 sm:h-8 sm:w-10"/><span className="block text-center leading-none"><span className="block text-[19px] font-semibold tracking-[.10em] sm:text-[22px]">ÉCLAT</span><span className="mt-1 block text-[8px] font-semibold tracking-[.29em]">BY TUBA</span></span></span>}
function SearchForm({close}:{close?:()=>void}){return <form action="/products" onSubmit={close} className="flex min-w-0 items-center gap-1 rounded-full border border-[#EAD2DA] bg-white px-3"><input name="q" aria-label="Search makeup" placeholder="Find makeup..." className="min-w-0 flex-1 bg-transparent py-2.5 text-sm"/><button aria-label="Search" className="grid h-11 w-8 shrink-0 place-items-center text-[#792845]"><SearchIcon/></button></form>}
function SearchIcon(){return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>}
export function Header({announcement,logoUrl,navLabels,checkoutEnabled}:{announcement:string;logoUrl:string;navLabels:{shop:string;collections:string;guides:string};checkoutEnabled:boolean}){
  const {items,totalItems,subtotal,updateQuantity,removeItem}=useCart();
  const {slugs,toggle,ready}=useWishlist();
  const [panel,setPanel]=useState<Panel|null>(null);
  const [saved,setSaved]=useState<SavedProduct[]>([]);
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
  useEffect(()=>{if(panel!=="wishlist")return;const controller=new AbortController();setSavedState("loading");fetch("/api/products",{signal:controller.signal,cache:"no-store"}).then(async res=>{if(!res.ok)throw Error("Unavailable");const data=await res.json();if(!Array.isArray(data.products))throw Error("Unavailable");setSaved(data.products);setSavedState("ready")}).catch(()=>{if(!controller.signal.aborted)setSavedState("error")});return()=>controller.abort()},[panel]);
  useEffect(()=>{const listener=(e:Event)=>{const kind=(e as CustomEvent).detail;if(kind==="bag")setPanel("bag");if(kind==="wishlist")setPanel("wishlist")};window.addEventListener("eclat-open-panel",listener);return()=>window.removeEventListener("eclat-open-panel",listener)},[]);
  const links=[["/products",navLabels.shop],["/collections",navLabels.collections],["/products/rhode-lip-tint","Rhode"],["/products/kiko-3d-hydra-lipgloss","Kiko"],["/guides",navLabels.guides],["/track","Track order"],["/contact","Help"],["/about","Our story"]];
  const logo=logoUrl&&logoUrl!=="/brand-logo.webp"&&!logoFailed?<img src={logoUrl} onError={()=>setLogoFailed(true)} alt="Éclat by Tuba" className="h-10 w-28 object-contain" width={112} height={40}/>:<BrandWordmark/>;
  const titles={menu:"Find your favourites",bag:"Your beauty bag",wishlist:"Saved with love",search:"Find your shade"};
  return <header className="sticky top-0 z-50 border-b border-[#EAD2DA] bg-[#FFFDF9] shadow-sm">
    <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
    <div className="bg-[#792845] px-2 py-1 text-center text-[10px] font-medium text-white sm:text-xs">{announcement}</div>
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-1 px-2 py-1 sm:gap-3 sm:px-5">
      <button type="button" aria-label="Open shopping menu" aria-expanded={panel==="menu"} aria-haspopup="dialog" className={iconClass+" lg:hidden"} onClick={()=>setPanel("menu")}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6h16M4 12h16M4 18h12"/></svg></button>
      <Link href="/" className="shrink-0" aria-label="Éclat by Tuba home">{logo}</Link>
      <nav aria-label="Main navigation" className="hidden items-center gap-3 text-sm font-semibold text-[#650D30] lg:flex xl:gap-5">
        {links.slice(0,4).map(([href,label])=><Link key={href} href={href} aria-current={pathname===href?"page":undefined} className="rounded-lg px-1 py-2 hover:bg-[#FBE3EB]">{label}</Link>)}
        <button className="rounded-lg px-1 py-2 hover:bg-[#FBE3EB]" onClick={()=>setPanel("menu")} aria-expanded={panel==="menu"} aria-haspopup="dialog">More <span aria-hidden="true">⌄</span></button>
      </nav>
      <div className="hidden w-full max-w-[245px] xl:block"><SearchForm/></div>
      <div className="flex shrink-0 items-center">
        <button type="button" aria-label="Open search" aria-haspopup="dialog" className={iconClass+" xl:hidden"} onClick={()=>setPanel("search")}><SearchIcon/></button>
        <button type="button" aria-label={`Favourites, ${slugs.length} items`} aria-haspopup="dialog" className={iconClass} onClick={()=>setPanel("wishlist")}><HeartIcon filled={slugs.length>0}/></button>
        <button type="button" aria-label={`Shopping bag, ${totalItems} items`} aria-haspopup="dialog" className={iconClass} onClick={()=>setPanel("bag")}><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 8h16l-1 13H5L4 8Zm4 0V6a4 4 0 0 1 8 0v2"/><path d="M12 13c-3-3-6 1 0 5 6-4 3-8 0-5Z" fill="#E2A2B4" stroke="none"/></svg>{totalItems>0&&<span className="absolute right-0 top-0 min-w-5 rounded-full bg-[#792845] px-1 text-center text-[10px] leading-5 text-white">{totalItems}</span>}</button>
      </div>
    </div>
    <nav aria-label="Makeup categories" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-[#F2E4E8] px-2 py-0.5 lg:justify-center">{collections.map(([slug,name])=><Link key={slug} href={"/collections/"+slug} className="shrink-0 rounded-full px-3 py-2 text-xs font-medium text-[#650D30] hover:bg-[#F8DCE4]">{name}</Link>)}</nav>
    <dialog ref={dialog} aria-labelledby="shopping-panel-title" className={`eclat-drawer ${panel==="menu"?"eclat-drawer-left":""}`} onCancel={e=>{e.preventDefault();close()}} onClose={()=>{if(closingTimer.current)clearTimeout(closingTimer.current);if(dialog.current)delete dialog.current.dataset.closing;setPanel(null)}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
      {panel&&<div className="flex h-full min-h-0 flex-col bg-[#FFFDF9]">
        <div className="flex items-center justify-between border-b border-[#EAD2DA] p-3"><div className="flex items-center gap-2"><Bow className="w-9"/><h2 id="shopping-panel-title" className="text-lg font-semibold text-[#792845]">{titles[panel]}</h2></div><button type="button" aria-label="Close panel" className={iconClass} onClick={close}><span aria-hidden="true" className="text-2xl">×</span></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
          {(panel==="menu"||panel==="search")&&<SearchForm close={close}/>}
          {panel==="menu"&&<><div className="mt-3 grid grid-cols-2 gap-2">{collections.map(([slug,name])=><Link onClick={close} key={slug} href={"/collections/"+slug} className="flex items-center gap-2 rounded-xl border border-[#EAD2DA] bg-[#FFF5F6] p-2 text-sm font-semibold text-[#650D30]"><BeautyArt kind={slug} className="w-10 shrink-0"/>{name}</Link>)}</div><nav aria-label="All shopping links" className="mt-3 grid grid-cols-2 gap-1 border-t border-[#EAD2DA] pt-2">{links.map(([href,label])=><Link key={href} href={href} onClick={close} className="rounded-xl px-3 py-3 text-sm hover:bg-[#FBE3EB]">{label}</Link>)}</nav></>}
          {panel==="bag"&&(items.length?items.map(i=><div key={i.id} className="flex gap-3 border-b border-[#EAD2DA] py-3"><Link onClick={close} href={"/products/"+i.slug} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#FFF0F5]">{i.imageUrl&&<img src={i.imageUrl} alt={i.name} className="h-full w-full object-contain"/>}</Link><div className="min-w-0 flex-1"><Link onClick={close} href={"/products/"+i.slug} className="text-sm font-semibold">{i.name}</Link><p className="text-sm text-[#792845]">{money(i.price*i.quantity)}</p><div className="flex flex-wrap items-center gap-1"><button aria-label={"Decrease "+i.name} onClick={()=>updateQuantity(i.id,i.quantity-1)} className="h-10 w-10 rounded-full border">−</button><span className="px-1 text-sm">{i.quantity}</span><button aria-label={"Increase "+i.name} disabled={i.quantity>=20} onClick={()=>updateQuantity(i.id,i.quantity+1)} className="h-10 w-10 rounded-full border disabled:opacity-50">+</button><button onClick={()=>removeItem(i.id)} className="ml-1 min-h-10 text-xs underline">Remove</button></div></div></div>):<div className="py-8 text-center"><BeautyArt className="mx-auto w-28"/><p className="mt-2 text-sm">Your bag is waiting for something lovely.</p></div>)}
          {panel==="wishlist"&&(!ready||savedState==="loading"?<p role="status" className="p-3 text-sm">Opening your favourites…</p>:savedState==="error"?<p role="alert" className="p-3 text-sm">Could not load favourites. <Link onClick={close} href="/wishlist" className="underline">Open full list</Link></p>:slugs.length?slugs.map(slug=>{const p=saved.find(x=>x.slug===slug);if(!p)return <div key={slug} className="flex items-center justify-between border-b py-3 text-sm"><span>Item unavailable</span><button onClick={()=>toggle(slug,"",0)} className="underline">Remove</button></div>;return <div key={slug} className="flex items-center gap-3 border-b border-[#EAD2DA] py-3"><Link onClick={close} href={"/products/"+slug} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#FFF0F5]">{p.images?.[0]&&<img src={p.images[0]} alt={p.name} className="h-full w-full object-contain"/>}</Link><div className="min-w-0 flex-1"><Link onClick={close} href={"/products/"+slug} className="text-sm font-semibold">{p.name.replace(/\s*\(100% Original\)\s*Imported/gi,"").replace(/\b100%\s+original\b/gi,"").trim()}</Link><p className="text-sm text-[#792845]">{money(Number(p.price))}</p><Link onClick={close} href={"/products/"+slug} className="text-xs underline">View product</Link></div><button aria-label={"Remove "+p.name} onClick={()=>toggle(slug,p.id,Number(p.price))} className={iconClass}><HeartIcon filled/></button></div>}):<div className="py-8 text-center"><BeautyArt className="mx-auto w-28"/><p className="mt-2 text-sm">Save the makeup you love.</p></div>)}
        </div>
        {(panel==="bag"||panel==="wishlist")&&<div className="space-y-2 border-t border-[#EAD2DA] bg-[#FFF5F6] p-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">{panel==="bag"&&items.length>0&&<><div className="flex justify-between text-sm font-semibold"><span>Subtotal</span><span>{money(subtotal)}</span></div><p className="text-xs">Delivery Rs 250 · Cash on delivery</p><Link href={checkoutEnabled?"/checkout":"/cart"} onClick={close} className="block rounded-full bg-[#792845] py-3 text-center text-sm font-semibold text-white">{checkoutEnabled?"Checkout · "+money(subtotal+250):"View shopping bag"}</Link></>}<Link href={panel==="bag"?"/cart":"/wishlist"} onClick={close} className="block text-center text-xs font-semibold underline">View full {panel==="bag"?"bag":"favourites"}</Link><button onClick={close} className="block min-h-11 w-full text-sm font-semibold text-[#792845]">Continue shopping</button></div>}
      </div>}
    </dialog>
  </header>
}