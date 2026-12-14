"use client";
import {useEffect,useRef,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {useCart} from "@/context/CartContext";
import {useWishlist} from "@/context/WishlistContext";

// One controller for the server-rendered homepage cards; no individual
// card hydration, per-card context subscriptions or per-card effects.
export function HomeCardInteractions({children}:{children:ReactNode}){
  const root=useRef<HTMLDivElement>(null);
  const router=useRouter();
  const {items}=useCart();
  const {slugs,ready,toggle}=useWishlist();
  useEffect(()=>{
    const bag=new Set(items.map(i=>i.productId));
    const saved=new Set(slugs);
    root.current?.querySelectorAll<HTMLElement>("[data-home-card]").forEach(card=>{
      const heart=card.querySelector<HTMLButtonElement>("[data-home-heart]");
      const active=saved.has(card.dataset.slug||"");
      if(heart){
        heart.disabled=!ready;
        heart.setAttribute("aria-pressed",String(active));
        heart.setAttribute("aria-label",active?"Remove from favourites":"Save to favourites");
      }
      const badge=card.querySelector<HTMLElement>("[data-home-stock]");
      if(badge){
        const inBag=bag.has(card.dataset.productId||"");
        const out=card.dataset.available==="false";
        badge.hidden=!inBag&&!out;
        badge.textContent=card.dataset.checkoutEnabled==="false"?"Online ordering paused":out?"Out of stock":inBag?"In your bag":"";
      }
    });
  },[items,slugs,ready,children]);
  useEffect(()=>{
    const el=root.current;
    if(!el)return;
    const failed=(img:HTMLImageElement)=>{img.hidden=true;const label=img.closest("[data-home-card]")?.querySelector<HTMLElement>("[data-home-photo]");if(label)label.hidden=false};
    const fallback=(e:Event)=>{if(e.target instanceof HTMLImageElement&&e.target.matches("[data-home-image]"))failed(e.target)};
    el.addEventListener("error",fallback,true);
    el.querySelectorAll<HTMLImageElement>("[data-home-image]").forEach(img=>{if(img.complete&&!img.naturalWidth)failed(img)});
    return()=>el.removeEventListener("error",fallback,true);
  },[children]);
  return <div ref={root} onClick={e=>{
    if(!(e.target instanceof Element))return;
    const control=e.target.closest<HTMLElement>("[data-home-action]");
    if(!control||!root.current?.contains(control))return;
    const card=control.closest<HTMLElement>("[data-home-card]");
    if(!card)return;
    const slug=card.dataset.slug||"",id=card.dataset.productId||"";
    if(control.dataset.homeAction==="heart"){if(ready)toggle(slug,id,Number(card.dataset.price));return}
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(control.dataset.homeAction==="quick"){e.preventDefault();window.dispatchEvent(new CustomEvent("eclat-open-panel",{detail:{kind:"quick",slug}}));return}
    if(control instanceof HTMLAnchorElement&&control.dataset.homeAction==="product"){e.preventDefault();router.push(control.getAttribute("href")!)}
  }}>{children}</div>
}
