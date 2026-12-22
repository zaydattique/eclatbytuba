"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import {useCart} from "@/context/CartContext";

type Offer={productId:string;variantId:string|null;slug:string;name:string;shade:string|null;category:string;categoryName:string;price:number;image:string|null;imageKind:"shade"|"product"|null;finish:string};
type Catalogue={items:Offer[];config:{occasions:Record<string,string[]>};shipping:number;asOf:string;ordering:boolean};
type Basket=Offer[];
const id=(o:Offer)=>o.productId+":"+(o.variantId||"");
const money=(n:number)=>"Rs "+n.toLocaleString("en-PK",{maximumFractionDigits:2});
const minor=(n:number)=>Math.round(n*100);
const sum=(b:Basket)=>b.reduce((s,o)=>s+minor(o.price),0)/100;
const href=(o:Offer)=>"/products/"+o.slug+(o.variantId?"?shade="+encodeURIComponent(o.variantId):"");
const occasions=[["daily","Daily","Everyday essentials"],["work","Work","Weekday routine"],["wedding","Wedding","Event makeup"],["gift","Gift","A present to share"]];
import {cities} from "@/lib/delivery-cities";

function Photo({offer,className,eager=false}:{offer?:Offer;className:string;eager?:boolean}){
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[offer?.image]);
 return offer?.image&&!failed?<img src={offer.image} alt="" loading={eager?"eager":"lazy"} onError={()=>setFailed(true)} className={className+" bg-[#FFF5F7] object-contain"}/>:<span aria-hidden="true" className={className+" flex items-center justify-center bg-[#FFF5F7] text-xs text-[#65535B]"}>No photo</span>;
}

// Bound the search while retaining low, middle and high spend candidates.
function candidates(items:Offer[],slots:string[],limit:number,finish:string):Basket[]{
 let rows:Basket[]=[[]];
 for(const category of slots){
  const choices=items.filter(o=>o.category===category&&(!finish||o.finish.toLowerCase()===finish.toLowerCase())).sort((a,b)=>a.price-b.price||id(a).localeCompare(id(b)));
  const next:Basket[]=[];
  for(const b of rows)for(const o of choices){
   if(b.some(x=>x.productId===o.productId))continue;
   const n=[...b,o];if(minor(sum(n))<=limit)next.push(n);
  }
  next.sort((a,b)=>sum(a)-sum(b)||a.map(id).join().localeCompare(b.map(id).join()));
  rows=next.length>180?Array.from({length:180},(_,i)=>next[Math.floor(i*(next.length-1)/179)]):next;
  if(!rows.length)break;
 }
 return rows.filter(b=>b.length===slots.length);
}
function compare(items:Offer[],slots:string[],limit:number,finish:string){
 const all=candidates(items,slots,limit,finish),used=new Set<string>();
 return [{label:"Lowest cost",target:0},{label:"Balanced",target:limit*.65},{label:"Premium",target:limit}].flatMap(t=>{
  const sorted=[...all].sort((a,b)=>Math.abs(minor(sum(a))-t.target)-Math.abs(minor(sum(b))-t.target));
  const basket=sorted.find(b=>!used.has(b.map(id).sort().join("|")));
  if(!basket)return [];
  used.add(basket.map(id).sort().join("|"));return [{label:t.label,basket}];
 });
}
export function BasketPlanner(){
 const cart=useCart(),catalogRef=useRef<Catalogue|null>(null);
 const [catalog,setCatalog]=useState<Catalogue|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[stale,setStale]=useState(false);
 const [budget,setBudget]=useState("5000"),[occasion,setOccasion]=useState("gift"),[city,setCity]=useState("Lahore"),[categories,setCategories]=useState<string[]>([]),[finish,setFinish]=useState(""),[duplicate,setDuplicate]=useState(false),[selected,setSelected]=useState<string|null>(null),[swaps,setSwaps]=useState<Record<string,Offer>>({}),[print,setPrint]=useState("");
 async function refresh(initial=false){
  setLoading(true);setError("");
  try{
   const r=await fetch("/api/basket-planner",{cache:"no-store"});if(!r.ok)throw Error();
   const d=await r.json() as Catalogue,old=catalogRef.current;
   if(old&&(JSON.stringify(old.items)!==JSON.stringify(d.items)||old.shipping!==d.shipping||JSON.stringify(old.config)!==JSON.stringify(d.config))){
    setStale(true);setSwaps({});setSelected(null);
   }
   catalogRef.current=d;setCatalog(d);
   if(initial)setCategories((d.config.occasions.gift||[]).filter(c=>d.items.some(o=>o.category===c)).slice(0,3));
   return d;
  }catch{setError("Catalogue could not be refreshed. Please retry.");return null}finally{setLoading(false)}
 }
 useEffect(()=>{void refresh(true);const focus=()=>void refresh();window.addEventListener("focus",focus);return()=>window.removeEventListener("focus",focus)},[]);
 const cats=useMemo(()=>[...new Map((catalog?.items||[]).map(o=>[o.category,o.categoryName])).entries()],[catalog]);
 const finishes=useMemo(()=>[...new Set((catalog?.items||[]).map(o=>o.finish).filter(Boolean))].sort(),[catalog]);
 const amount=Number(budget),slots=duplicate?[...categories,...categories]:categories;
 const valid=Number.isFinite(amount)&&amount>0&&amount<=1000000&&slots.length>0&&slots.length<=6;
 const options=useMemo(()=>catalog&&valid?compare(catalog.items,duplicate?[...categories,...categories]:categories,minor(amount)-minor(catalog.shipping),finish):[],
 // eslint-disable-next-line react-hooks/exhaustive-deps
 [catalog,valid,categories,duplicate,amount,finish]);
 const reset=()=>{setSwaps({});setSelected(null);setNotice("");setStale(false)};
 const chooseOccasion=(v:string)=>{setOccasion(v);setCategories((catalog?.config.occasions[v]||[]).filter(c=>cats.some(([s])=>s===c)).slice(0,3));reset()};
 const toggle=(c:string)=>{setCategories(old=>old.includes(c)?old.filter(x=>x!==c):old.length<4?[...old,c]:old);reset()};
 async function add(b:Basket){
  if(busy)return;
  setBusy(true);setError("");setNotice("");
  try{
   const fresh=await refresh();if(!fresh)throw Error("Catalogue refresh failed. Retry before adding.");if(!fresh.ordering)throw Error("Ordering is currently unavailable.");
   const current=b.map(o=>fresh.items.find(x=>id(x)===id(o)));
   if(current.some((o,i)=>!o||minor(o.price)!==minor(b[i].price))||minor(fresh.shipping)!==minor(catalog?.shipping||0)){setStale(true);throw Error("Prices or availability changed. Review the refreshed baskets.")}
   const lines=current as Basket;
   const existing=cart.items.map(i=>({productId:i.productId,variantId:i.variantId||null,quantity:i.quantity}));
   for(const o of lines){const match=existing.find(i=>i.productId===o.productId&&i.variantId===o.variantId);if(match)match.quantity++;else existing.push({productId:o.productId,variantId:o.variantId,quantity:1})}
   const r=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items:existing})});
   const quote=await r.json();if(!r.ok||!Array.isArray(quote.lines))throw Error(quote.error||"Stock could not be confirmed. Refresh and review.");
   if(existing.some(i=>{
    const q=quote.lines.find((l:any)=>l.productId===i.productId&&(l.variantId||null)===i.variantId);
    const expected=lines.find(o=>o.productId===i.productId&&o.variantId===i.variantId)?.price??cart.items.find(c=>c.productId===i.productId&&(c.variantId||null)===i.variantId)?.price;
    return !q||minor(q.price)!==minor(expected??0);
   })||minor(quote.shippingCost)!==minor(fresh.shipping))throw Error("Bag prices changed. Review your bag before adding.");
   if(!cart.addBatch(lines.map(o=>({productId:o.productId,variantId:o.variantId,name:o.name+(o.shade?" / "+o.shade:""),price:o.price,slug:o.slug,imageUrl:o.image})),cart.items))throw Error("Your bag changed or reached its limit. Review it and try again.");
   setNotice(lines.length+" items added to your bag.");
  }catch(e){setError(e instanceof Error?e.message:"Could not add basket.")}finally{setBusy(false)}
 }
 async function share(b:Basket){
  const text=["Éclat by Tuba checklist",...b.map(o=>"[ ] "+o.name+(o.shade?" / "+o.shade:"")+" "+money(o.price)+" https://eclatbytuba.store"+href(o)),"Products "+money(sum(b)),"Delivery "+money(catalog?.shipping||0),"Total "+money(sum(b)+(catalog?.shipping||0)),"Budget left "+money(amount-sum(b)-(catalog?.shipping||0)),"Prices checked "+catalog?.asOf].join("\n");
  try{if(navigator.share)await navigator.share({text});else await navigator.clipboard.writeText(text);setNotice("Checklist ready.")}catch{setNotice("Sharing unavailable. Use print instead.")}
 }
 const photoFor=(category:string)=>catalog?.items.find(o=>o.category===category&&o.image);
 return <div className="mt-6 space-y-5">
 <style>{`@media print { body * {visibility:hidden} .planner-print[data-print=selected],.planner-print[data-print=selected] * {visibility:visible} .planner-print[data-print=selected] {position:absolute;top:0;left:0;width:100%} .planner-actions {display:none!important} }`}</style>
 <section className="space-y-5 rounded-2xl border border-[#EAD2DA] bg-[#FFF8F4] p-4 sm:p-6">
 <fieldset><legend className="text-xl font-semibold">Choose your occasion</legend>
 <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{occasions.map(([v,label,sub])=>{
  const photo=(catalog?.config.occasions[v]||[]).map(photoFor).find(Boolean);
  return <button key={v} type="button" aria-pressed={occasion===v} onClick={()=>chooseOccasion(v)} disabled={!catalog} className={"overflow-hidden rounded-xl border text-left "+(occasion===v?"border-[#792845] bg-[#FFE8F0]":"border-[#EAD2DA] bg-white")}>
   <Photo offer={photo} className="h-24 w-full"/>
   <span className="block p-3"><span className="block font-semibold">{label}</span><span className="block text-xs">{sub}</span></span>
  </button>
 })}</div></fieldset>
 <div className="grid gap-3 sm:grid-cols-3">
 <label className="text-sm font-semibold">Total budget in PKR<input type="number" min="1" max="1000000" step=".01" value={budget} onChange={e=>{setBudget(e.target.value);reset()}} className="mt-1 w-full rounded-xl border bg-white p-3 text-base font-normal"/></label>
 <label className="text-sm font-semibold">Delivery city<select value={city} onChange={e=>{setCity(e.target.value);reset()}} className="mt-1 w-full rounded-xl border bg-white p-3 text-base font-normal">{cities.map(c=><option key={c.slug}>{c.name}</option>)}<option>Other Pakistan city</option></select></label>
 <label className="text-sm font-semibold">Recorded finish<select value={finish} onChange={e=>{setFinish(e.target.value);reset()}} className="mt-1 w-full rounded-xl border bg-white p-3 text-base font-normal"><option value="">Any finish</option>{finishes.map(f=><option key={f}>{f}</option>)}</select></label>
 </div>
 <fieldset><legend className="text-xl font-semibold">Choose product categories</legend><p className="mt-1 text-sm">Select up to four categories, or up to three when choosing two products per category.</p>
 <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{cats.map(([c,n])=><button key={c} type="button" aria-pressed={categories.includes(c)} disabled={!categories.includes(c)&&categories.length>=(duplicate?3:4)} onClick={()=>toggle(c)} className={"flex min-h-16 items-center gap-2 rounded-xl border p-2 text-left text-sm "+(categories.includes(c)?"border-[#792845] bg-[#FFE8F0]":"border-[#EAD2DA] bg-white")}>
 <Photo offer={photoFor(c)} className="h-12 w-12 shrink-0 rounded-lg"/><span className="font-semibold">{n}</span>
 </button>)}</div></fieldset>
 <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={duplicate} onChange={e=>{setDuplicate(e.target.checked);if(e.target.checked)setCategories(old=>old.slice(0,3));reset()}}/>Two different products per selected category</label>
 </section>
 {loading&&<p role="status" className="rounded-xl bg-[#FFF5F7] p-4">Refreshing catalogue…</p>}
 {error&&<p role="alert" className="rounded-xl border border-[#EAD2DA] p-3 text-[#792845]">{error} <button onClick={()=>void refresh(!catalog)} className="underline">Retry refresh</button></p>}
 {stale&&<p role="status">Catalogue changed. Review the updated options. <button onClick={()=>setStale(false)} className="underline">Dismiss</button></p>}
 {catalog&&<p className="text-sm text-[#65535B]">Standard delivery to {city}: {money(catalog.shipping)} per order. Prices checked {new Date(catalog.asOf).toLocaleString("en-PK",{timeZone:"Asia/Karachi"})} PKT. Finish filters use recorded shade data only.</p>}
 {catalog&&<button onClick={()=>void refresh()} disabled={loading} className="rounded-lg border border-[#EAD2DA] px-3 py-2 text-sm">Refresh prices and availability</button>}
 {!loading&&!catalog&&<button onClick={()=>void refresh(true)}>Load catalogue</button>}
 {catalog&&!valid&&<p role="status">Enter a valid budget and select at least one category.</p>}
 {catalog&&valid&&!options.length&&<p role="status" className="rounded-xl border p-4">No available basket fits. Try fewer categories, any finish or a higher budget.</p>}
 {catalog&&valid&&!!options.length&&<section><h2 className="text-2xl font-semibold">Compare your baskets</h2>
 <p className="mt-1 text-sm">Lowest cost uses the cheapest matching items. Balanced targets 65% of the product budget. Premium targets the highest spend within it. These are spending options, not quality ratings. Fewer options appear when distinct baskets are unavailable.</p>
 <div className="mt-4 grid gap-4 lg:grid-cols-3">{options.map(({label,basket:original})=>{
  const b=original.map((o,i)=>swaps[label+":"+i]||o),total=sum(b)+catalog.shipping;
  return <article key={label} data-print={print===label?"selected":undefined} className="planner-print rounded-2xl border border-[#EAD2DA] bg-white p-4">
   <h3 className="text-xl font-semibold text-[#792845]">{label}</h3><p className="text-sm">{b.length} items</p>
   <ul className="mt-3 space-y-3">{b.map((o,i)=><li key={id(o)} className="border-b border-[#EAD2DA] pb-3">
    <div className="flex gap-3"><Link href={href(o)} aria-label={"View "+o.name}><Photo offer={o} className="h-28 w-28 rounded-xl"/></Link>
    <div className="min-w-0"><Link href={href(o)} className="font-semibold underline">{o.name}</Link><p className="text-sm">{o.shade||o.categoryName}</p>{o.variantId&&o.imageKind==="product"&&<p className="text-xs">Product photo</p>}{o.finish&&<p className="text-xs">Finish: {o.finish}</p>}<p className="mt-2 text-sm">{money(o.price)} · In stock</p></div></div>
    {selected===label&&<label className="planner-actions mt-2 block text-xs">Swap item<select className="mt-1 w-full rounded border p-2 text-sm" value={id(o)} onChange={e=>{
     const replacement=catalog.items.find(x=>id(x)===e.target.value);if(!replacement)return;
     const next=b.map((x,n)=>n===i?replacement:x);if(minor(sum(next)+catalog.shipping)<=minor(amount)&&new Set(next.map(x=>x.productId)).size===next.length)setSwaps(old=>({...old,[label+":"+i]:replacement}));
    }}>{catalog.items.filter(x=>x.category===o.category&&(!finish||x.finish.toLowerCase()===finish.toLowerCase())&&(id(x)===id(o)||!b.some(y=>y.productId===x.productId))&&minor(sum(b)-o.price+x.price+catalog.shipping)<=minor(amount)).map(x=><option key={id(x)} value={id(x)}>{x.name} {x.shade} {money(x.price)}</option>)}</select></label>}
   </li>)}</ul>
   <dl className="mt-3 space-y-1 text-sm"><div className="flex justify-between"><dt>Products</dt><dd>{money(sum(b))}</dd></div><div className="flex justify-between"><dt>Delivery</dt><dd>{money(catalog.shipping)}</dd></div><div className="flex justify-between text-lg font-semibold"><dt>Total</dt><dd>{money(total)}</dd></div><div className="flex justify-between"><dt>Budget left</dt><dd>{money(amount-total)}</dd></div></dl>
   <p className="mt-3 text-xs text-[#65535B]">Prices checked {new Date(catalog.asOf).toLocaleString("en-PK",{timeZone:"Asia/Karachi"})} PKT. Standard delivery is charged once per order. Checkout confirms the final total.</p>
   <div className="planner-actions mt-4 flex flex-wrap gap-2">
    <button disabled={busy||loading||!!error||!catalog.ordering||!cart.hydrated} onClick={()=>void add(b)} className="w-full rounded-lg bg-[#792845] px-3 py-3 font-semibold text-white disabled:opacity-50">{busy?"Checking bag…":"Add to bag"}</button>
    <button onClick={()=>setSelected(selected===label?null:label)} className="rounded-lg border px-3 py-2">{selected===label?"Done swapping":"Swap items"}</button>
    <button onClick={()=>void share(b)} className="rounded-lg border px-3 py-2">Share</button>
    <button onClick={()=>{setPrint(label);setTimeout(()=>window.print(),50)}} className="rounded-lg border px-3 py-2">Print</button>
   </div>
  </article>
 })}</div></section>}
 {catalog&&!catalog.ordering&&<p>Online ordering is currently paused.</p>}
 <p role="status">{notice} {notice&&<Link href="/cart" className="underline">View bag</Link>}</p>
 </div>
}
