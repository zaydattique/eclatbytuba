"use client";
import {Button} from "@eclat/ui";
import {useCart} from "@/context/CartContext";
import type {Product} from "@/lib/products";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {trackEvent} from "@/components/AnalyticsBeacon";
export function AddToCartButton({product,sticky}:{product:Product;sticky?:boolean}){
  const {addItem}=useCart(),router=useRouter();
  const [selected,setSelected]=useState(""),[added,setAdded]=useState(false);
  const variants=product.variants?.filter(v=>v.isActive)||[];
  const requiresShade=!!product.variants?.length||!!product.metadata?.variants?.length;
  const variant=variants.find(v=>v.id===selected);
  const price=variant?.price??Number(product.price);
  const unavailable=requiresShade?!variant||variant.inventory<=0:product.inventory<=0;
  function add(buy:boolean){
    if(unavailable)return;
    addItem({productId:product.id,variantId:variant?.id,name:product.name+(variant?" / "+variant.name:""),price,imageUrl:variant?.imageUrl||product.images[0]||null,slug:product.slug});
    try{trackEvent("add_to_cart",{productId:product.id,variantId:variant?.id,value:price,currency:"PKR",quantity:1});}catch{}
    setAdded(true);if(buy)router.push("/checkout");
  }
  // Variant selection has one source of truth; do not render a second independent sticky selector.
  if(sticky&&requiresShade)return null;
  const controls=<><Button size="lg" disabled={unavailable} onClick={()=>add(false)} className="w-full">{unavailable?(requiresShade?"Choose an available shade":"Out of stock"):added?"Added to bag":"Add to bag"}</Button>{!sticky&&<Button size="lg" disabled={unavailable} onClick={()=>add(true)} className="w-full">Buy now</Button>}</>;
  if(sticky)return <div className="fixed bottom-0 inset-x-0 z-40 border-t border-[#F0D6E0] bg-white p-3 md:hidden">{controls}</div>;
  return <div className="w-full space-y-3">{requiresShade&&<fieldset><legend className="text-sm font-semibold">Pick your shade</legend><div className="mt-2 flex flex-wrap gap-2">{variants.map(v=><button type="button" key={v.id} disabled={v.inventory<=0} aria-pressed={selected===v.id} onClick={()=>{setSelected(v.id);setAdded(false);}} className={"rounded-full border px-3 py-2 text-sm disabled:opacity-50 "+(selected===v.id?"border-[#A84A66] bg-[#FFE8F0]":"border-[#F0D6E0]")}>{v.name}{v.inventory<=0?" · unavailable":""}</button>)}</div><p className="mt-2 text-sm">PKR {price.toLocaleString()}</p></fieldset>}{controls}</div>;
}
