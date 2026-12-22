"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {useCart} from "@/context/CartContext";
type Offer={productId:string;variantId:string|null;slug:string;name:string;shade:string|null;category:string;categoryName:string;price:number;stock:number;image:string|null;finish:string};
type Catalogue={items:Offer[];config:{occasions:Record<string,string[]>};shipping:number;asOf:string;ordering:boolean};
type Basket=Offer[];
const key=(o:Offer)=>o.variantId||o.productId;
const money=(n:number)=>"Rs "+n.toLocaleString("en-PK",{maximumFractionDigits:2});
const sum=(b:Basket)=>b.reduce((s,o)=>s+Math.round(o.price*100),0)/100;
function combinations(items:Offer[],categories:string[],limit:number,finish:string):Basket[]{
 let rows:Basket[]=[[]];
 for(const category of categories){
  const choices=items.filter(o=>o.category===category&&o.stock>0&&(!finish||o.finish.toLowerCase()===finish.toLowerCase())).sort((a,b)=>a.price-b.price||key(a).localeCompare(key(b)));
  const next:Basket[]=[];
  for(const row of rows)for(const o of choices){
   if(row.some(x=>x.productId===o.productId))continue;
   const candidate=[...row,o];if(sum(candidate)<=limit)next.push(candidate);
  }
  // Retain a spread of prices and distinct products for comparison.
  next.sort((a,b)=>sum(a)-sum(b));
  if(next.length>120){const spread:Basket[]=[];for(let i=0;i<120;i++)spread.push(next[Math.floor(i*(next.length-1)/119)]);rows=spread}else rows=next;
  if(!rows.length)break;
 }
 return rows.filter(b=>b.length===categories.length);
}
export function BasketPlanner(){
 const cart=useCart();
 const [catalog,setCatalog]=useState<Catalogue|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const [printLabel,setPrintLabel]=useState("");
 const [budget,setBudget]=useState("5000"),[occasion,setOccasion]=useState("gift"),[city,setCity]=useState("Lahore"),[categories,setCategories]=useState<string[]>([]),[finish,setFinish]=useState(""),[duplicates,setDuplicates]=useState(false),[chosen,setChosen]=useState<Basket|null>(null),[generated,setGenerated]=useState(false);
 async function refresh(){const r=await fetch("/api/basket-planner",{cache:"no-store"});if(!r.ok)throw Error("Catalogue unavailable. Please retry.");return await r.json() as Catalogue}
 useEffect(()=>{refresh().then(d=>{setCatalog(d);setCategories((d.config.occasions.gift||[]).filter(c=>d.items.some(o=>o.category===c)).slice(0,3))}).catch(e=>setError(String(e.message)))},[]);
 const cats=useMemo(()=>[...new Map((catalog?.items||[]).map(o=>[o.category,o.categoryName])).entries()],[catalog]);
 const finishes=useMemo(()=>[...new Set((catalog?.items||[]).map(o=>o.finish).filter(Boolean))].sort(),[catalog]);
 const amount=Number(budget),valid=Number.isFinite(amount)&&amount>0&&amount<=1000000&&categories.length>0;
 const slots=duplicates?[...categories,...categories]:categories;
 const options=useMemo(()=>{
  if(!catalog||!generated||!valid||slots.length>6)return [];
  const all=combinations(catalog.items,slots,amount-catalog.shipping,finish);
  const picks:Basket[]=[];
  for(const b of [...all].reverse()){
   if(!picks.some(p=>p.filter(x=>b.some(y=>y.productId===x.productId)).length===b.length))picks.push(b);
   if(picks.length===3)break;
  }
  return picks;
 // slots is derived from categories and duplicates.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[catalog,generated,valid,amount,categories,duplicates,finish]);
 const reset=()=>{setGenerated(false);setChosen(null);setNotice("");setError("")};
 function selectOccasion(v:string){setOccasion(v);setCategories((catalog?.config.occasions[v]||[]).slice(0,3));reset()}
 function toggleCategory(v:string){setCategories(old=>old.includes(v)?old.filter(x=>x!==v):old.length<4?[...old,v]:old);reset()}
 async function add(b:Basket){
  setBusy(true);setError("");setNotice("");
  try{
   const fresh=await refresh();setCatalog(fresh);
   if(!fresh.ordering||!cart.hydrated)throw Error("Ordering is currently unavailable.");
   const current=b.map(o=>fresh.items.find(x=>key(x)===key(o)&&x.productId===o.productId));
   if(current.some((x,i)=>!x||x.price!==b[i].price))throw Error("Prices or availability changed. Review the refreshed options.");
   const lines=current as Offer[];
   const existing=cart.items.map(i=>({productId:i.productId,variantId:i.variantId||null,quantity:i.quantity}));
   for(const o of lines){
    const match=existing.find(i=>i.productId===o.productId&&i.variantId===o.variantId);
    if(match){match.quantity++;if(match.quantity>20||match.quantity>o.stock)throw Error("Your bag already contains the available quantity.");}
    else existing.push({productId:o.productId,variantId:o.variantId,quantity:1});
   }
   if(existing.length>30||cart.items.length+lines.filter(o=>!cart.items.some(i=>i.productId===o.productId&&(i.variantId||null)===o.variantId)).length>50)throw Error("Bag item limit reached.");
   const r=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items:existing})});
   const quote=await r.json();if(!r.ok)throw Error(quote.error||"Stock could not be confirmed.");
   if(!Array.isArray(quote.lines)||existing.some(i=>{const line=quote.lines.find((l:any)=>l.productId===i.productId&&(l.variantId||null)===i.variantId);const expected=lines.find(o=>o.productId===i.productId&&o.variantId===i.variantId)?.price??cart.items.find(c=>c.productId===i.productId&&(c.variantId||null)===i.variantId)?.price;return !line||line.price!==expected}))throw Error("Your bag price changed. Review your bag before adding.");
   for(const o of lines)cart.addItem({productId:o.productId,variantId:o.variantId,name:o.name+(o.shade?" / "+o.shade:""),price:o.price,slug:o.slug,imageUrl:o.image||undefined,quantity:1});
   setNotice("Added "+lines.length+" items to your bag.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to add items.")}finally{setBusy(false)}
 }
 function swap(index:number,replacement:Offer){
  if(!chosen)return;const next=chosen.map((o,i)=>i===index?replacement:o);
  if(sum(next)+(catalog?.shipping||0)>amount||new Set(next.map(o=>o.productId)).size!==next.length)return;
  setChosen(next);setNotice("");
 }
 async function share(b:Basket){
  const text=["Éclat by Tuba shopping checklist",...b.map(o=>"[ ] "+o.name+(o.shade?" / "+o.shade:"")+" "+money(o.price)+" https://eclatbytuba.store/products/"+o.slug+(o.variantId?"?shade="+encodeURIComponent(o.variantId):"")),"Items: "+money(sum(b)),"Standard delivery: "+money(catalog?.shipping||0),"Total: "+money(sum(b)+(catalog?.shipping||0)),"Prices checked "+catalog?.asOf].join("\n");
  try{if(navigator.share)await navigator.share({text});else await navigator.clipboard.writeText(text);setNotice("Checklist ready.")}catch{setNotice("Sharing cancelled or unavailable. You can print the checklist.")}
 }
 const card=(b:Basket,label:string)=><article key={label} data-print={printLabel===label?"selected":undefined} className="planner-print rounded-xl border border-[#EAD2DA] bg-white p-4">
  <h3 className="text-lg font-semibold">{label}</h3><p className="text-sm">{b.length} catalogue items</p>
  <ul className="divide-y">{b.map(o=><li key={key(o)} className="flex gap-3 py-3">
   {o.image&&<img src={o.image} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-lg object-contain"/>}
   <div className="min-w-0 flex-1"><Link href={"/products/"+o.slug+(o.variantId?"?shade="+encodeURIComponent(o.variantId):"")} className="font-semibold text-[#792845] underline">{o.name}</Link>
   <p className="text-xs">{o.shade||o.categoryName}{o.finish?" · "+o.finish:""} · In stock</p></div><span className="text-sm font-semibold">{money(o.price)}</span>
  </li>)}</ul>
  <p className="border-t pt-2 text-sm">Products {money(sum(b))} + delivery {money(catalog?.shipping||0)}</p>
  <p className="text-lg font-semibold">Total {money(sum(b)+(catalog?.shipping||0))}</p>
  <div className="planner-actions mt-3 flex flex-wrap gap-2">
   <button disabled={busy} onClick={()=>setChosen(b)} className="rounded-lg border px-3 py-2">Review and swap</button>
   <button disabled={busy||!catalog?.ordering} onClick={()=>void add(b)} className="rounded-lg bg-[#792845] px-3 py-2 text-white">Add basket to bag</button>
   <button onClick={()=>void share(b)} className="rounded-lg border px-3 py-2">Share checklist</button>
   <button onClick={()=>{setPrintLabel(label);setTimeout(()=>window.print(),50)}} className="rounded-lg border px-3 py-2">Print</button>
  </div>
 </article>;
 return <div className="mt-5 space-y-5">
 <style>{`@media print { body * { visibility:hidden } .planner-print[data-print=selected],.planner-print[data-print=selected] * { visibility:visible } .planner-print[data-print=selected] { position:absolute; top:0; left:0; width:100% } .planner-actions { display:none!important } }`}</style>
 <form className="planner-actions space-y-4 rounded-xl border bg-[#FFF8F4] p-4" onSubmit={e=>{e.preventDefault();if(!valid||slots.length>6){setError("Enter a valid budget and select up to six items.");return}setGenerated(true);setChosen(null);setError("");setNotice("")}}>
 <div className="grid gap-3 sm:grid-cols-2">
 <label>Budget including delivery (PKR)<input type="number" min="1" max="1000000" step="0.01" required value={budget} onChange={e=>{setBudget(e.target.value);reset()}} className="mt-1 w-full rounded border p-3"/></label>
 <label>Occasion<select value={occasion} onChange={e=>selectOccasion(e.target.value)} className="mt-1 w-full rounded border p-3">{["daily","work","wedding","gift"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
 <label>Delivery city<select value={city} onChange={e=>{setCity(e.target.value);reset()}} className="mt-1 w-full rounded border p-3">{["Lahore","Karachi","Islamabad","Rawalpindi","Faisalabad","Multan","Other Pakistan city"].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Preferred finish<select value={finish} onChange={e=>{setFinish(e.target.value);reset()}} className="mt-1 w-full rounded border p-3"><option value="">Any finish</option>{finishes.map(f=><option key={f}>{f}</option>)}</select></label>
 </div>
 <fieldset><legend className="font-semibold">Desired categories</legend><div className="mt-2 flex flex-wrap gap-3">{cats.map(([slug,name])=><label key={slug} className="flex items-center gap-1"><input type="checkbox" checked={categories.includes(slug)} disabled={!categories.includes(slug)&&categories.length>=4} onChange={()=>toggleCategory(slug)}/>{name}</label>)}</div></fieldset>
 <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={duplicates} onChange={e=>{setDuplicates(e.target.checked);reset()}}/>Include a second item per selected category</label>
 <button disabled={!catalog||!valid||slots.length>6} className="rounded-lg bg-[#792845] px-5 py-3 font-semibold text-white">Compare baskets</button>
 </form>
 {!catalog&&<button onClick={()=>refresh().then(setCatalog).catch(e=>setError(e.message))} className="rounded border p-2">Retry catalogue</button>}
 {catalog&&<p className="text-xs text-[#65535B]">Delivery to {city}: {money(catalog.shipping)} per order. Prices checked {new Date(catalog.asOf).toLocaleString("en-PK",{timeZone:"Asia/Karachi"})} PKT. Finish filters require recorded finish for every item. Occasion suggests categories only.</p>}
 {generated&&<><p className="text-sm">Totals equal item prices plus one standard delivery charge. No discounts are assumed. Options favour higher spend within your limit.</p>
 {!options.length&&<p role="status">No available combination fits these selections. Try a higher budget, fewer categories or any finish.</p>}
 <div className="grid gap-3 lg:grid-cols-3">{options.map((b,i)=>card(b,"Option "+(i+1)))}</div></>}
 {chosen&&<section className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Review alternatives</h2>{chosen.map((o,i)=><label key={i} className="mt-3 block text-sm">{o.categoryName}: {o.name}<select className="mt-1 w-full rounded border p-2" value={key(o)} onChange={e=>{const next=catalog?.items.find(x=>key(x)===e.target.value);if(next)swap(i,next)}}>{(catalog?.items||[]).filter(x=>x.category===o.category&&(!finish||x.finish.toLowerCase()===finish.toLowerCase())&&(key(x)===key(o)||!chosen.some(y=>y.productId===x.productId))&&sum(chosen)-o.price+x.price+(catalog?.shipping||0)<=amount).map(x=><option key={key(x)} value={key(x)}>{x.name} {x.shade} {money(x.price)}</option>)}</select></label>)}{card(chosen,"Selected basket")}</section>}
 <p role="status">{notice} {notice&&<Link href="/cart" className="underline">View bag</Link>}</p><p role="alert" className="text-[#792845]">{error}</p>
 </div>
}
