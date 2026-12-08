"use client";
import { useEffect,useRef, useState } from "react";
import Link from "next/link";
import {WhatsAppLink} from "@/components/WhatsAppLink";
import {Bow} from "@/components/BeautyArt";
import { Button, Input } from "@eclat/ui";
import { useCart } from "@/context/CartContext";
import {captureMarketingTouch} from "@/lib/marketing-touch";
import { trackEvent } from "@/components/AnalyticsBeacon";

const provinces=["Punjab","Sindh","Khyber Pakhtunkhwa","Balochistan","Islamabad Capital Territory","Gilgit-Baltistan","Azad Jammu and Kashmir"];
const fields=[["fullName","Full name","text",true],["email","Email","email",true],["phone","Pakistani mobile number","tel",true],["alternatePhone","Alternate mobile number","tel",false],["city","City","text",true],["area","Area / neighbourhood","text",true],["line1","House and street address","text",true],["landmark","Landmark","text",false],["postalCode","Postcode","text",false],["instructions","Delivery instructions","text",false]] as const;
export default function CheckoutPage(){
  const {items,subtotal,clearCart}=useCart();
  const [form,setForm]=useState({fullName:"",email:"",phone:"",alternatePhone:"",city:"",area:"",line1:"",landmark:"",postalCode:"",instructions:"",province:""});
  const [loading,setLoading]=useState(false),[error,setError]=useState(""),[order,setOrder]=useState<{orderNumber:string;total:number}|null>(null);
  const busy=useRef(false),started=useRef(false);
  useEffect(()=>{if(items.length&&!started.current){started.current=true;trackEvent("begin_checkout",{value:subtotal+250,currency:"PKR",contentIds:items.map(i=>i.variantId||i.productId),quantity:items.reduce((n,i)=>n+i.quantity,0)})}},[items,subtotal]);
  async function submit(e:React.FormEvent){
    e.preventDefault();if(busy.current)return;busy.current=true;setLoading(true);setError("");
    try{
      const {email,phone,...address}=form;
      const body={email,phone,shippingAddress:{...address,country:"PK",shippingMethod:"standard"},paymentMethod:"cod",items:items.map(i=>({productId:i.productId,variantId:i.variantId,quantity:i.quantity}))};
      const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(body)));
      const fingerprint=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
      const storageKey="eclat_checkout_attempt";
      let attempt:{fingerprint:string;key:string}|null=null;
      try{attempt=JSON.parse(sessionStorage.getItem(storageKey)||"null");}catch{}
      if(!attempt||attempt.fingerprint!==fingerprint){attempt={fingerprint,key:crypto.randomUUID()};sessionStorage.setItem(storageKey,JSON.stringify(attempt));}
      const res=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":attempt.key},body:JSON.stringify({...body,marketing:{consent:!!captureMarketingTouch(),touch:captureMarketingTouch()}})});
      const data=await res.json();if(!res.ok)throw new Error(data.error||"Checkout failed.");
      setOrder({orderNumber:data.order.orderNumber,total:Number(data.order.total)});clearCart();
      try{sessionStorage.removeItem(storageKey);trackEvent("purchase",{orderId:data.order.id,value:Number(data.order.total),currency:"PKR",paymentMethod:"cod",contentIds:data.order.contentIds,quantity:data.order.numItems});}catch{}
    }catch(e){setError(e instanceof Error?e.message:"Unable to place order.");}finally{busy.current=false;setLoading(false);}
  }
  if(order)return <main className="mx-auto max-w-lg px-5 py-16 text-center"><div className="rounded-[28px] border border-[#EAC5D2] bg-[#FFFDF9] p-8"><Bow className="mx-auto w-20"/><svg aria-hidden="true" viewBox="0 0 100 80" className="mx-auto h-24 w-28" fill="none" stroke="#C45C7A" strokeWidth="2.5"><path fill="#FFE8F0" d="M18 35h64v37H18z"/><path fill="#FFF0F5" d="M12 25h76v13H12z"/><path d="M50 25v47M50 25C20 25 18 1 32 7c12 4 18 18 18 18Zm0 0C80 25 82 1 68 7c-12 4-18 18-18 18Z"/></svg><h1 className="mt-4 text-3xl font-semibold text-[#792845]">A little beauty mail is coming!</h1><p className="mt-3">Order received: <strong className="break-all">{order.orderNumber}</strong></p><p className="mt-3">Cash on delivery: PKR {order.total.toLocaleString()}</p><p className="mt-4 rounded-xl bg-[#FFF0F5] p-3 text-sm text-[#6B5E62]">Your confirmation email is queued. Please check your inbox, including Spam or Junk if you cannot find it. </p><Link href="/track" className="mt-4 inline-block text-sm font-semibold text-[#792845] underline">Track your parcel</Link><div className="mt-4"><WhatsAppLink message={"Hi Éclat by Tuba! I need help with order "+order.orderNumber} label="Order support on WhatsApp"/></div><Link href="/products" className="mt-6 inline-block text-[#C45C7A] underline">Continue shopping</Link></div></main>;
  if(!items.length)return <main className="px-5 py-16 text-center"><h1 className="text-2xl font-semibold">Your shopping bag is empty</h1><Link className="mt-4 inline-block underline" href="/products">Explore the boutique</Link></main>;
  return <main className="mx-auto max-w-5xl px-5 py-10"><div className="rounded-[24px] border border-[#EAC5D2] bg-[#FFF8F3] p-5"><Bow className="mb-2 w-14"/><p className="text-xs font-semibold uppercase tracking-widest text-[#792845]">Your beauty mail</p><h1 className="mt-2 text-3xl font-semibold text-[#792845]">Where shall we send your parcel?</h1></div><p className="mt-2 text-sm text-[#6B5E62]">Cash on delivery · Standard shipping Rs 250 · Pakistan</p><form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-2"><section className="space-y-4 rounded-[24px] border border-[#F0D6E0] bg-white p-5"><h2 className="text-lg font-semibold">Delivery details</h2>{fields.map(([key,label,type,required])=><label key={key} className="block text-sm font-medium">{label}{!required?" (optional)":""}<Input className="mt-1" type={type} required={required} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}<label className="block text-sm font-medium">Province / territory<select required value={form.province} onChange={e=>setForm({...form,province:e.target.value})} className="mt-1 w-full rounded-xl border border-[#F0D6E0] p-3"><option value="">Select province</option>{provinces.map(p=><option key={p}>{p}</option>)}</select></label></section><section className="h-fit space-y-4 rounded-[24px] border border-[#F0D6E0] bg-white p-5"><h2 className="text-lg font-semibold">Your shopping bag</h2><div className="rounded-xl border border-[#EAD2DA] bg-[#FFF8F6] p-3 text-sm font-medium text-[#792845]">Cash on delivery · no advance payment</div>{items.map(i=><div key={i.id} className="flex justify-between gap-3 text-sm"><span>{i.name} × {i.quantity}</span><span>PKR {(i.price*i.quantity).toLocaleString()}</span></div>)}<div className="border-t border-[#F0D6E0] pt-4 text-sm">Standard delivery: PKR 250</div><p className="font-semibold">Estimated COD total: PKR {(subtotal+250).toLocaleString()}</p><p className="text-xs text-[#6B5E62]">Final amount and stock are validated by our store when you place the order. Please check your inbox and Spam or Junk folder for your order confirmation.</p>{error&&<p role="alert" className="text-sm text-[#C45C5C]">{error}</p>}<Button type="submit" disabled={loading} className="w-full">{loading?"Placing order…":"Place my COD order"}</Button><WhatsAppLink message="Hi Éclat by Tuba! I need help with checkout." label="Checkout help"/></section></form></main>;
}
