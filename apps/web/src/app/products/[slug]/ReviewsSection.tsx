"use client";
import {useState} from "react";
import {Button} from "@eclat/ui";

type Review={id:string;rating:number;title?:string|null;body?:string|null;authorName?:string|null;imageUrl?:string|null;createdAt:string};
const field="w-full rounded-xl border border-[#EAD2DA] bg-white px-3 py-2.5 text-sm";
export function ReviewsSection({productId,reviews,stats}:{productId:string;reviews:Review[];stats:{average:number;count:number}}){
  const [open,setOpen]=useState(false),[requestId,setRequestId]=useState(""),[email,setEmail]=useState(""),[code,setCode]=useState(""),[name,setName]=useState(""),[rating,setRating]=useState(0),[body,setBody]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState(""),[done,setDone]=useState(false);
  async function submit(e:React.FormEvent){
    e.preventDefault();if(busy)return;
    setBusy(true);setError("");setMessage("");
    try{
      const payload=requestId?{action:"submit",productId,requestId,code,authorName:name,rating,body}:{action:"request",productId,email};
      const r=await fetch("/api/reviews",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const data=await r.json();
      if(!r.ok){setError(typeof data.error==="string"?data.error:"Please try again.");return}
      if(!requestId){setRequestId(data.requestId);setMessage(data.message)}
      else{setDone(true);setOpen(false);setRequestId("");setCode("");setEmail("");setName("");setRating(0);setBody("");setMessage(data.message)}
    }catch{setError("Unable to connect. Please try again.")}
    finally{setBusy(false)}
  }
  return <section id="reviews" aria-labelledby="reviews-heading" className="mt-3 scroll-mt-28 rounded-2xl border border-[#EAD2DA] bg-white p-3 sm:p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="reviews-heading" className="text-lg font-semibold text-[#402635]">Beauty notes &amp; reviews</h2>
        <p className="mt-1 flex items-center gap-2 text-sm text-[#65535B]"><span aria-hidden="true" className="text-[#A23C61]">{stats.count?"★":"☆☆☆☆☆"}</span>{stats.count?stats.average.toFixed(1)+" / 5 · "+stats.count+" "+(stats.count===1?"review":"reviews"):"0 reviews yet"}</p>
      </div>
      {!done&&<Button variant="outline" onClick={()=>{setOpen(!open);setError("")}}>{open?"Close":"Write a review"}</Button>}
    </div>
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#65535B]"><span>Reviews managed by <a className="font-semibold text-[#792845] underline" href="https://threezero.agency/" target="_blank" rel="noopener noreferrer nofollow">Threezero Agency</a> on behalf of Éclat by Tuba.</span><span>Email and purchase checked before submission.</span></div>
    {message&&<p role="status" className="mt-3 rounded-lg bg-[#FFF8F4] p-2 text-sm text-[#792845]">{message}</p>}
    {open&&<form onSubmit={submit} className="mt-3 space-y-3 rounded-xl border border-[#EAD2DA] bg-[#FFF8F6] p-3">
      {!requestId?<><h3 className="font-semibold text-[#792845]">Verify your email</h3><p className="text-xs text-[#65535B]">Use the email from your delivered order for this product. No order number needed. Your email stays private.</p><label className="block text-sm">Email address<input className={field} type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label></>:<>
      <h3 className="font-semibold text-[#792845]">Tell us what you think</h3>
      <label className="block text-sm">Email verification code<input className={field} autoComplete="one-time-code" required maxLength={12} pattern="[A-Fa-f0-9]{12}" value={code} onChange={e=>setCode(e.target.value.trim().toUpperCase())}/></label>
      <label className="block text-sm">Display name<input className={field} autoComplete="nickname" required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
      <fieldset><legend className="text-sm">Your rating</legend><div className="flex gap-1">{[1,2,3,4,5].map(n=><label key={n} className="relative grid h-11 w-11 cursor-pointer place-items-center rounded-lg border bg-white text-2xl text-[#A23C61] focus-within:ring-2 focus-within:ring-[#792845]"><input type="radio" required name="rating" value={n} checked={rating===n} onChange={()=>setRating(n)} className="sr-only" aria-label={n+" star"+(n===1?"":"s")}/><span aria-hidden="true">{n<=rating?"★":"☆"}</span></label>)}</div></fieldset>
      <label className="block text-sm">Your experience<textarea className={field} required minLength={10} maxLength={2000} rows={4} value={body} onChange={e=>setBody(e.target.value)} placeholder="How did it look, feel or work for you?"/></label>
      <p className="text-xs text-[#65535B]">Your display name, rating and review will be public after moderation. Honest positive and negative experiences are welcome. Do not include phone numbers, email addresses or order details. <a href="/privacy" className="underline">Privacy policy</a>.</p>
      <button type="button" disabled={busy} onClick={()=>{setRequestId("");setCode("");setError("");setMessage("")}} className="min-h-11 text-xs font-semibold underline text-[#792845]">Change email / request a new code (after 90 seconds)</button></>}
      {error&&<p role="alert" className="text-sm text-[#792845]">{error}</p>}
      <Button type="submit" disabled={busy||!!requestId&&rating===0}>{busy?"Working…":requestId?"Verify & submit review":"Send verification code"}</Button>
    </form>}
    {!reviews.length&&<div className="mt-3 rounded-xl border border-dashed border-[#EAD2DA] bg-[#FFFDF9] p-4 text-center"><svg aria-hidden="true" viewBox="0 0 64 48" className="mx-auto h-10 w-14" fill="#F7D9E3" stroke="#A23C61" strokeWidth="1.5"><path d="M32 19C8 0 2 12 10 25c6 9 16 5 22-1M32 19C56 0 62 12 54 25c-6 9-16 5-22-1M29 24 16 42l13-4 3 5 3-19M35 24 48 42l-13-4-3 5-3-19"/><rect x="27" y="17" width="10" height="12" rx="3"/></svg><p className="mt-2 text-sm font-semibold">Be the first to share your experience</p><p className="mt-1 text-xs text-[#65535B]">Real reviews from verified purchases will appear here.</p></div>}
    <div className="mt-3 space-y-2">{reviews.map(r=><article key={r.id} className="rounded-xl border border-[#EAD2DA] p-3"><div className="flex flex-wrap items-center gap-2 text-xs"><span aria-label={r.rating+" out of 5 stars"} className="text-[#A23C61]">{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</span><span className="rounded-full bg-[#FFF0F4] px-2 py-1 font-medium text-[#792845]">Verified purchase</span></div>{r.title&&<p className="mt-2 font-semibold text-sm">{r.title}</p>}{r.body&&<p className="mt-1 break-words text-sm">{r.body}</p>}<p className="mt-2 text-xs text-[#65535B]">{r.authorName||"Customer"} · {new Date(r.createdAt).toLocaleDateString("en-GB",{timeZone:"UTC"})}</p>{r.imageUrl&&<img src={r.imageUrl} alt="Customer review photo" loading="lazy" className="mt-2 h-24 w-24 rounded-lg object-cover"/>}</article>)}</div>
  </section>
}
