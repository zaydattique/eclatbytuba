"use client";
import {useEffect,useState} from "react";
import {PlannerMappings} from "./PlannerMappings";
import Link from "next/link";
import {EditorialFields} from "@/components/EditorialFields";
import type {ProductEditorial,SeoPageContent,SeoPageRecord,SeoRedirect} from "@eclat/db";
type History={createdAt:string;action:string;detail:{snapshot?:SeoPageRecord;revision?:number}};
type Check={id:string;name:string;slug:string;flags:string[]};
const blank:SeoPageContent={title:"",description:"",heading:"",intro:"",indexable:true,sections:[],faqs:[],links:[]};
export function SeoEditor(){
 const [paths,setPaths]=useState<string[]>([]),[checks,setChecks]=useState<Check[]>([]),[path,setPath]=useState(""),[draft,setDraft]=useState<SeoPageContent>(blank),[revision,setRevision]=useState(0),[history,setHistory]=useState<History[]>([]),[preview,setPreview]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[redirects,setRedirects]=useState<SeoRedirect[]>([]),[redirectVersion,setRedirectVersion]=useState(""),[tab,setTab]=useState("pages"),[query,setQuery]=useState("");
 async function request(url:string,body?:unknown){const r=await fetch(url,{cache:"no-store",...(body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error||"Request failed.");return d}
 async function loadPage(p:string){setBusy(true);setMessage("");setPreview(false);try{const d=await request("/api/seo?path="+encodeURIComponent(p));setPath(p);setRevision(d.page?.revision||0);setDraft(d.page?.draft||{...blank});setHistory(d.history)}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 useEffect(()=>{request("/api/seo").then(d=>{setPaths(d.pages);setChecks(d.products)}).catch(e=>setMessage(String(e)))},[]);
 async function loadRedirects(){setBusy(true);try{const d=await request("/api/seo?redirects=1");setRedirects(d.rows);setRedirectVersion(d.version)}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 async function save(action:string){
  if(busy)return;
  if(action==="publish"&&!window.confirm("Publish this page's search content?"))return;
  setBusy(true);setMessage("");
  try{const d=await request("/api/seo",{path,content:draft,revision,action});setRevision(d.revision);setDraft(d.draft);const h=await request("/api/seo?path="+encodeURIComponent(path));setHistory(h.history);setMessage(action==="publish"?"Published.":"Draft saved.")}catch(e){setMessage(String(e))}finally{setBusy(false)}
 }
 async function saveRedirects(){if(busy||!window.confirm("Publish these permanent redirects?"))return;setBusy(true);try{const d=await request("/api/seo",{action:"redirects",rows:redirects,version:redirectVersion});setRedirectVersion(d.version);setRedirects(d.rows);setMessage("Redirects saved.")}catch(e){setMessage(String(e))}finally{setBusy(false)}}
 const editor:ProductEditorial={...draft,media:[]};
 const change=(v:ProductEditorial)=>setDraft(d=>({...d,heading:v.heading,indexable:v.indexable,sections:v.sections,faqs:v.faqs,links:v.links}));
 return <main className="max-w-5xl space-y-4"><h1 className="text-2xl font-semibold">Search &amp; redirects</h1>
  <nav className="flex flex-wrap gap-2">{["pages","products","redirects","planner"].map(t=><button key={t} disabled={busy} className={"rounded border px-3 py-2 capitalize "+(tab===t?"bg-[#792845] text-white":"bg-white")} onClick={()=>{setTab(t);setMessage("");if(t==="redirects")void loadRedirects()}}>{t}</button>)}</nav>
  <p role="status" className="text-sm">{message}</p>
  {tab==="planner"&&<PlannerMappings/>}
  {tab==="pages"&&<section className="space-y-3 rounded-xl border bg-white p-4">
   <label className="block text-sm">Page<select className="mt-1 w-full rounded border p-2" disabled={busy} value={path} onChange={e=>void loadPage(e.target.value)}><option value="">Choose a page</option>{paths.map(p=><option key={p}>{p}</option>)}</select></label>
   {path&&<><p className="text-xs">Canonical URL is fixed to {path}. Core policy and hub pages remain indexable.</p>
    {(["title","description","heading","intro"] as const).map(k=><label key={k} className="block text-sm capitalize">{k}<textarea className="mt-1 w-full rounded border p-2" maxLength={k==="title"?85:k==="description"?160:k==="heading"?200:3000} value={draft[k]} onChange={e=>setDraft(d=>({...d,[k]:e.target.value}))}/></label>)}
    <EditorialFields value={editor} onChange={change}/>
    <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={()=>void save("save")} className="rounded border px-3 py-2">Save draft</button><button disabled={busy} onClick={()=>void save("publish")} className="rounded bg-[#792845] px-3 py-2 text-white">Publish</button><button onClick={()=>setPreview(v=>!v)} className="rounded border px-3 py-2">Preview</button><button disabled={busy} onClick={()=>void loadPage(path)} className="rounded border px-3 py-2">Reload</button></div>
    {preview&&<article className="rounded border bg-[#FFF8F4] p-4"><p className="text-xs">{draft.title} · {draft.description}</p><h2 className="text-xl font-semibold">{draft.heading}</h2><p>{draft.intro}</p>{draft.sections.map((s,i)=><section key={i}><h3 className="font-semibold">{s.heading}</h3><p>{s.body}</p></section>)}{draft.faqs.map((f,i)=><section key={i}><h3 className="font-semibold">{f.question}</h3><p>{f.answer}</p></section>)}{draft.links.map((l,i)=><p key={i}>{l.label} · {l.path}</p>)}</article>}
    <details><summary className="cursor-pointer text-sm font-semibold">Revision history</summary>{history.map((h,i)=><div key={i} className="border-b py-2 text-xs">{h.action} · {h.createdAt}{h.detail.snapshot&&<button className="ml-2 underline" onClick={()=>{setDraft(h.detail.snapshot!.draft);setMessage("Revision loaded into editor. Save or publish to apply.")}}>Load revision</button>}</div>)}</details>
   </>}
  </section>}
  {tab==="products"&&<section className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Catalogue readiness</h2><p className="text-xs">Review evidence in Products. These checks do not represent Google approval.</p><input className="my-3 w-full rounded border p-2" placeholder="Search products" value={query} onChange={e=>setQuery(e.target.value)}/>{checks.filter(c=>c.name.toLowerCase().includes(query.toLowerCase())).map(c=><div key={c.id} className="border-b py-3"><Link className="font-semibold text-[#792845] underline" href={"/products/"+c.id}>{c.name}</Link><p className="text-xs">{c.flags.length?c.flags.join(" · "):"No current flags"}</p></div>)}</section>}
  {tab==="redirects"&&<section className="space-y-2 rounded-xl border bg-white p-4"><h2 className="font-semibold">Legacy redirects</h2><p className="text-xs">Use unused /pages/, /products/, /collections/ or /guides/ paths and an existing canonical destination.</p>
   {redirects.map((r,i)=><div key={i} className="flex flex-wrap gap-2">{(["from","to"] as const).map(k=><input key={k} aria-label={k} placeholder={k==="from"?"/pages/old":"/collections/lip-gloss"} className="min-w-0 flex-1 rounded border p-2 text-sm" value={r[k]} onChange={e=>setRedirects(old=>old.map((x,n)=>n===i?{...x,[k]:e.target.value}:x))}/>)}<button onClick={()=>setRedirects(old=>old.filter((_,n)=>n!==i))} className="text-xs underline">Remove</button></div>)}
   <button disabled={busy||!redirectVersion} onClick={()=>setRedirects(old=>[...old,{from:"",to:""}])} className="rounded border px-3 py-2">Add redirect</button><button disabled={busy||!redirectVersion} onClick={()=>void saveRedirects()} className="rounded bg-[#792845] px-3 py-2 text-white">Publish redirects</button>
  </section>}
 </main>
}
