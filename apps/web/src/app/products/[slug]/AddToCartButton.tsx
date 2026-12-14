"use client";
import {Button} from "@eclat/ui";
import Link from "next/link";
import {useCart} from "@/context/CartContext";
import type {Product} from "@/lib/products";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {trackEvent} from "@/components/AnalyticsBeacon";
export function AddToCartButton({product,sticky,checkoutEnabled=true,whatsapp,initialShade,compact=false}:{product:Product;sticky?:boolean;checkoutEnabled?:boolean;whatsapp?:string;initialShade?:string;compact?:boolean}){
 const {addItem,items}=useCart(),router=useRouter();
 const variants=product.variants?.filter(v=>v.isActive)||[];
 const requiresShade=!!product.variants?.length||!!product.metadata?.variants?.length;
 const [selected,setSelected]=useState(variants.some(v=>v.id===initialShade)?initialShade||"":"");const [added,setAdded]=useState(false);const [quantity,setQuantity]=useState(1);const controlsRef=useRef<HTMLDivElement>(null);const [controlsVisible,setControlsVisible]=useState(true);
 useEffect(()=>{const el=controlsRef.current;if(compact||!el||typeof IntersectionObserver==="undefined")return;const observer=new IntersectionObserver(([entry])=>setControlsVisible(entry.isIntersecting),{threshold:0.25});observer.observe(el);return()=>observer.disconnect()},[compact]);
 useEffect(()=>{setSelected(initialShade||"");setAdded(false);setQuantity(1)},[initialShade,product.id]);
 useEffect(()=>{if(compact)return;const restore=()=>{setSelected(new URL(window.location.href).searchParams.get("shade")||"");setAdded(false);setQuantity(1)};window.addEventListener("popstate",restore);return()=>window.removeEventListener("popstate",restore)},[compact]);
 const variant=variants.find(v=>v.id===selected);
 const pricedOptions=variants.some(v=>v.inventory>0)?variants.filter(v=>v.inventory>0):variants;
 const price=variant?.price??(pricedOptions.length?Math.min(...pricedOptions.map(v=>v.price??Number(product.price))):Number(product.price));
 useEffect(()=>{trackEvent("view_item",{productId:product.id,value:Number(product.price),currency:"PKR"})},[product.id,product.price]);
 const inStock=product.trackInventory!==false&&(requiresShade?variants.some(v=>v.inventory>0):product.inventory>0);
 const inBag=items.filter(i=>i.productId===product.id&&(i.variantId||null)===(variant?.id||null)).reduce((sum,i)=>sum+i.quantity,0);
 const available=Math.max(0,Math.min(20,variant?.inventory??(requiresShade?0:product.inventory))-inBag);
 const unavailable=!checkoutEnabled||!inStock||(requiresShade&&(!variant||variant.inventory<=0))||quantity>available;
 function add(buy:boolean){
   if(unavailable)return;
   addItem({productId:product.id,variantId:variant?.id,name:product.name+(variant?" / "+variant.name:""),price,imageUrl:variant?variant.imageUrl||null:product.images[0]||null,slug:product.slug,quantity});
   try{trackEvent("add_to_cart",{productId:product.id,variantId:variant?.id,value:price*quantity,currency:"PKR",quantity});}catch{}
   setAdded(true);if(buy)router.push("/checkout");else window.dispatchEvent(new CustomEvent("eclat-open-panel",{detail:"bag"}));
 }
 if(sticky)return null;
 const label=!inStock?"Out of stock":!checkoutEnabled?"Order enquiries":requiresShade&&!variant?"Choose your shade":available===0?"Available stock in your bag":added&&inBag>0?"Added to your bag":"Add to bag";
 const whatsappUrl=whatsapp&&/^92[0-9]{10}$/.test(whatsapp)?("https://wa.me/"+whatsapp+"?text="+encodeURIComponent("Hi Éclat by Tuba! I'd like to ask about "+product.name+(variant?" ("+variant.name+")":"")+". https://eclatbytuba.store/products/"+product.slug)):null;
 return <div ref={controlsRef} className="w-full space-y-2">
 {requiresShade&&<fieldset><legend className="text-sm font-semibold text-[#792845]">Pick your shade</legend><div className="mt-2 flex flex-wrap gap-2">{variants.map(v=><a href={"/products/"+product.slug+"?shade="+encodeURIComponent(v.id)} key={v.id} aria-current={variant?.id===v.id?"true":undefined} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();setSelected(v.id);setAdded(false);setQuantity(1);const url=new URL(window.location.href);url.searchParams.set("shade",v.id);if(!compact&&url.href!==window.location.href)window.history.pushState(null,"",url);window.dispatchEvent(new CustomEvent("eclat-shade-selection",{detail:{productId:product.id,shadeId:v.id,image:v.imageUrl||null,compact}}))}} className={"min-h-11 rounded-full border px-3 py-2 text-sm disabled:opacity-50 "+(variant?.id===v.id?"border-[#A84A66] bg-[#FFE8F0]":"border-[#EAD2DA] bg-white")}>{v.name}{v.inventory<=0?" · unavailable":""}</a>)}</div><p className="mt-2 text-lg font-semibold text-[#792845]">{!variant&&pricedOptions.some(v=>(v.price??Number(product.price))!==price)?"From ":""}Rs {price.toLocaleString("en-PK")} per item</p>{variant&&<p role="status" className="text-xs text-[#65535B]">{variant.name} · {checkoutEnabled&&product.trackInventory!==false&&variant.inventory>0?"Available":"Currently unavailable"}{checkoutEnabled?" · Rs "+(price+250).toLocaleString("en-PK")+" with standard delivery for one.":""}</p>}</fieldset>}
 {checkoutEnabled&&inStock&&(!requiresShade||!!variant)&&<div className="flex items-center gap-3"><span className="text-sm font-semibold">Quantity</span><div className="flex items-center rounded-full border border-[#EAD2DA]"><button type="button" aria-label="Decrease quantity" className="h-11 w-11 disabled:opacity-40" disabled={quantity<=1} onClick={()=>setQuantity(q=>Math.max(1,q-1))}>−</button><span className="min-w-7 text-center text-sm">{quantity}</span><button type="button" aria-label="Increase quantity" className="h-11 w-11 disabled:opacity-40" disabled={quantity>=available} onClick={()=>setQuantity(q=>q+1)}>+</button></div></div>}
 {checkoutEnabled&&<div className="grid grid-cols-2 gap-2"><Button size="lg" disabled={unavailable} onClick={()=>add(false)} className="w-full active:scale-[.98]">{label}</Button><Button size="lg" variant="outline" disabled={unavailable} onClick={()=>add(true)} className="w-full active:scale-[.98]">Buy now</Button></div>}
 {added&&<p role="status" className="rounded-xl bg-[#FFF0F5] px-3 py-2 text-sm text-[#792845]">A little treat in your bag! <Link href="/cart" className="font-semibold underline">View bag</Link></p>}
 {whatsappUrl?<a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 px-2 text-xs font-semibold text-[#792845] underline"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M20 11.5a8 8 0 0 1-12 7L4 20l1.4-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8c0 4 3 7 7 7"/></svg>{checkoutEnabled?"Ask on WhatsApp":"Order enquiry on WhatsApp"}</a>:<Link href="/contact" className="block text-center text-sm font-semibold text-[#792845] underline">Need help choosing?</Link>}
 {!compact&&!controlsVisible&&checkoutEnabled&&inStock&&<div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-[#EAD2DA] bg-[#FFFDF9] px-3 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] shadow-md lg:hidden"><span className="shrink-0 text-sm font-bold text-[#792845]">Rs {price.toLocaleString("en-PK")}</span><Button size="lg" className="eclat-tap min-w-0 flex-1" onClick={()=>unavailable?controlsRef.current?.scrollIntoView({block:"center"}):add(false)}>{requiresShade&&!variant?"Choose shade":unavailable?"View options":"Add to bag"}</Button></div>}
 </div>;
}