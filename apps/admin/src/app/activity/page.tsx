import {requirePage} from "@/lib/access";
import {prisma} from "@eclat/db";
import Link from "next/link";
export const metadata={title:"Activity"};
const human=(v:string)=>v.toLowerCase().replaceAll("_"," ").replace(/^./,c=>c.toUpperCase());
function summary(value:unknown){
 if(!value||typeof value!=="object"||Array.isArray(value))return [];
 const d=value as Record<string,unknown>,out:{label:string;value:string}[]=[];
 const safe=(v:unknown)=>typeof v==="boolean"?(v?"Yes":"No"):typeof v==="number"?String(v):typeof v==="string"&&/^[A-Za-z0-9 _.,:/+-]{1,100}$/.test(v)?v:null;
 for(const [label,oldKey,newKey] of [["Stock","before","after"],["Price (PKR)","oldPrice","newPrice"],["Stock","oldStock","newStock"],["Fulfilment","from","to"],["Payment","paymentBefore","paymentAfter"],["Owner session","previous","version"]]){
  const old=safe(d[oldKey]),next=safe(d[newKey]);if(old!==null&&next!==null)out.push({label,value:old+" → "+next});
 }
 for(const key of ["scope","active","offers","rows","page","pages","totalRecords","approvalRevoked","discoveryApproval","trackingChanged","restock","reason","reconciledAt","job"]){
  // Free-text reasons may contain personal information. Keep their contents in the authorised source workflow.
  const v=key==="reason"?(typeof d.reason==="string"?"Recorded in source workflow":null):safe(d[key]);if(v!==null)out.push({label:human(key.replace(/([A-Z])/g," $1")),value:v});
 }
 if(Array.isArray(d.fields))out.push({label:"Fields changed",value:d.fields.map(x=>typeof x==="string"?safe(x):x&&typeof x==="object"?safe((x as Record<string,unknown>).field):null).filter(Boolean).slice(0,12).join(", ")||"Recorded"});
 return out;
}
export default async function ActivityPage({searchParams}:{searchParams?:Promise<{action?:string;page?:string}>}){
 await requirePage("/activity");
 const params=await searchParams||{},action=typeof params.action==="string"&&/^[A-Z0-9_]{1,80}$/.test(params.action)?params.action:"";
 const where=action?{action}:{},count=await prisma.adminAudit.count({where}),pages=Math.max(1,Math.ceil(count/50)),page=Math.min(pages,Math.max(1,Number.parseInt(params.page||"1",10)||1));
 const rows=await prisma.adminAudit.findMany({where,orderBy:[{createdAt:"desc"},{id:"desc"}],skip:(page-1)*50,take:50});
 const actors=await prisma.staffAccount.findMany({where:{id:{in:[...new Set(rows.map(r=>r.actor))]}},select:{id:true,name:true}});
 const byId=new Map(actors.map(a=>[a.id,a.name]));
 const actions=await prisma.adminAudit.findMany({distinct:["action"],select:{action:true},orderBy:{action:"asc"},take:100});
 return <main><h1 className="text-2xl font-semibold">Store activity</h1><p className="mt-2 text-sm">{count} matching recorded actions · PKT</p><form className="mt-3 flex flex-wrap gap-2"><label className="text-sm">Event type<select name="action" defaultValue={action} className="ml-2 rounded border bg-white p-2"><option value="">All events</option>{actions.map(a=><option value={a.action} key={a.action}>{human(a.action)}</option>)}</select></label><button className="rounded bg-[#792845] px-3 py-2 text-sm text-white">Filter</button></form><div className="mt-4 space-y-2">{rows.map(r=>{const details=summary(r.detail);return <article key={r.id} className="rounded-xl border bg-white p-4 text-sm"><div className="flex flex-wrap justify-between gap-2"><strong>{human(r.action)}</strong><span>{r.createdAt.toLocaleString("en-PK",{timeZone:"Asia/Karachi"})} PKT</span></div><p className="mt-1 text-xs">{r.actor==="admin-1"?"Store owner":byId.get(r.actor)||"Former staff / system"}</p>{details.length>0&&<dl className="mt-2 grid gap-1 sm:grid-cols-2">{details.slice(0,2).map((d,i)=><div key={i}><dt className="text-xs text-gray-600">{d.label}</dt><dd>{d.value}</dd></div>)}</dl>}<details className="mt-2"><summary className="cursor-pointer text-xs underline">Details</summary><p className="mt-1 break-all text-xs">Target: {r.target}</p>{details.slice(2).map((d,i)=><p key={i} className="mt-1 text-xs">{d.label}: {d.value}</p>)}{!details.length&&<p className="text-xs">Action recorded; no additional safe summary fields.</p>}</details></article>})}{!rows.length&&<p className="rounded-xl border bg-white p-4">No matching activity.</p>}</div><nav className="mt-4 flex justify-between text-sm" aria-label="Activity pages">{page>1?<Link href={"/activity?"+new URLSearchParams({action,page:String(page-1)})}>Previous</Link>:<span/>}<span>Page {page} of {pages}</span>{page<pages?<Link href={"/activity?"+new URLSearchParams({action,page:String(page+1)})}>Next</Link>:<span/>}</nav></main>
}
