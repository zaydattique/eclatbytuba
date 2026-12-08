"use client";
import {Button} from "@eclat/ui";
import Link from "next/link";
import {useCart} from "@/context/CartContext";
import type {Product} from "@/lib/products";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {trackEvent} from "@/components/AnalyticsBeacon";
export function AddToCartButton({product,sticky,checkoutEnabled=true,whatsapp,initialShade}:{product:Product;sticky?:boolean;checkoutEnabled?:boolean;whatsapp?:string;initialShade?:string}){
 const {addItem}=useCart(),router=useRouter();
 const variants=product.variants?.filter(v=>v.isActive)||[];
 const requiresShade=!!product.variants?.length||!!product.metadata?.variants?.length;
 const [selected,setSelected]=useState(variants.some(v=>v.id===initialShade)?initialShade||"":"");const [added,setAdded]=useState(false);
 const variant=variants.find(v=>v.id===selected);
 const price=variant?.price??Number(product.price);
 const inStock=requiresShade?variants.some(v=>v.inventory>0):product.inventory>0;
 const unavailable=!checkoutEnabled||!inStock||(requiresShade&&(!variant||variant.inventory<=0));
 function add(buy:boolean){
   if(unavailable)return;
   addItem({productId:product.id,variantId:variant?.id,name:product.name+(variant?" / "+variant.name:""),price,imageUrl:variant?.imageUrl||product.images[0]||null,slug:product.slug});
   try{trackEvent("add_to_cart",{productId:product.id,variantId:variant?.id,value:price,currency:"PKR",quantity:1});}catch{}
   setAdded(true);if(buy)router.push("/checkout");else window.dispatchEvent(new CustomEvent("eclat-shopping-feedback",{detail:"bag"}));
 }
 if(sticky)return null;
 const label=!inStock?"Out of stock":!checkoutEnabled?"Online ordering temporarily paused":requiresShade&&!variant?"Choose your shade":added?"Added to your bag":"Add to bag";
 const whatsappUrl=whatsapp&&/^92[0-9]{10}$/.test(whatsapp)?("https://wa.me/"+whatsapp+"?text="+encodeURIComponent("Hi Éclat by Tuba! I'd like to ask about "+product.name+(variant?" ("+variant.name+")":"")+". https://eclatbytuba.store/products/"+product.slug)):null;
 return <div className="w-full space-y-3">
 {requiresShade&&<fieldset><legend className="text-sm font-semibold text-[#792845]">Pick your shade</legend><div className="mt-2 flex flex-wrap gap-2">{variants.map(v=><button type="button" key={v.id} disabled={v.inventory<=0} aria-pressed={selected===v.id} onClick={()=>{setSelected(v.id);setAdded(false)}} className={"min-h-11 rounded-full border px-3 py-2 text-sm disabled:opacity-50 "+(selected===v.id?"border-[#A84A66] bg-[#FFE8F0]":"border-[#EAD2DA] bg-white")}>{v.name}{v.inventory<=0?" · unavailable":""}</button>)}</div><p className="mt-2 text-sm">Rs {price.toLocaleString("en-PK")}</p></fieldset>}
 <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><Button size="lg" disabled={unavailable} onClick={()=>add(false)} className="w-full active:scale-[.98]">{label}</Button><Button size="lg" variant="outline" disabled={unavailable} onClick={()=>add(true)} className="w-full active:scale-[.98]">Buy now</Button></div>
 {added&&<p role="status" className="rounded-xl bg-[#FFF0F5] px-3 py-2 text-sm text-[#792845]">A little treat in your bag! <Link href="/cart" className="font-semibold underline">View bag</Link></p>}
 {whatsappUrl?<a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#EAD2DA] bg-white px-4 py-2 text-sm font-semibold text-[#792845]"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M20 11.5a8 8 0 0 1-12 7L4 20l1.4-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8c0 4 3 7 7 7"/></svg>Ask on WhatsApp</a>:<Link href="/contact" className="block text-center text-sm font-semibold text-[#792845] underline">Need help choosing?</Link>}
 </div>;
}