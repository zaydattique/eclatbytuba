"use client";
import {useState} from "react";
import {merchantIdentity,merchantDistinctPhotos,merchantPack,merchantPackDescription,type MerchantPack,type PackKind,type PackItem} from "@eclat/config";
type PhotoState="missing"|"allowed"|"rejected";
const photoLabel=(state:PhotoState)=>state==="missing"?"Photo field blank":state==="rejected"?"Photo URL rejected":"URL permitted; verify image and rights";
type Identity={gtin:string;mpn:string;noIdentifiers:boolean};
type Row={id:string;sku:string;name:string;publicTitle:string;slug:string;group:number;pack:MerchantPack|null;packRequired:boolean;expectedUpdatedAt:string;brand:string;unbranded:boolean;approved:boolean;photo:string|null;photoState:PhotoState;base:Identity;variants:({id:string;sku:string;expectedVariantUpdatedAt:string;name:string;photo:string|null;photoState:PhotoState}&Identity)[];noActiveShade:boolean};
const field="w-full rounded-md border bg-white px-2 py-2 text-sm";
function Identifier({value,onChange}:{value:Identity;onChange:(v:Identity)=>void}){
 return <div className="grid gap-2 sm:grid-cols-2"><label className="text-xs">GTIN<input className={field} value={value.gtin} maxLength={14} disabled={value.noIdentifiers} onChange={e=>onChange({...value,gtin:e.target.value})}/></label><label className="text-xs">MPN<input className={field} value={value.mpn} maxLength={70} disabled={value.noIdentifiers} onChange={e=>onChange({...value,mpn:e.target.value})}/></label><label className="flex items-center gap-2 text-xs sm:col-span-2"><input type="checkbox" checked={value.noIdentifiers} onChange={e=>onChange({...value,noIdentifiers:e.target.checked,...(e.target.checked?{gtin:"",mpn:""}:{})})}/> No manufacturer GTIN or MPN actually exists</label></div>;
}

export function MerchantBatch({initial}:{initial:Row[]}){
 const [rows,setRows]=useState(initial),[selected,setSelected]=useState<string[]>([]),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[saved,setSaved]=useState(false);
 const update=(id:string,fn:(r:Row)=>Row)=>{setRows(prev=>prev.map(r=>r.id===id?fn(r):r));setConfirm(false)};
 const ready=(r:Row)=>(r.unbranded?!r.brand.trim():!!r.brand.trim())&&merchantDistinctPhotos(r.photo,r.variants.map(v=>v.photo))&&!r.noActiveShade&&(!r.packRequired||!!r.pack)&&(r.variants.length?r.variants.every(v=>!!v.photo&&!!merchantIdentity(v,r.brand.trim())):!!merchantIdentity(r.base,r.brand.trim()));
 const chosen=rows.filter(r=>selected.includes(r.id));
 async function save(){
  setBusy(true);setMessage("");
  try{const res=await fetch("/api/products",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"merchantBatch",confirm,rows:chosen.map(r=>({id:r.id,expectedUpdatedAt:r.expectedUpdatedAt,brand:r.brand,unbranded:r.unbranded,base:r.base,identifiers:Object.fromEntries(r.variants.map(v=>[v.id,v]))}))})});const data=await res.json();if(!res.ok){setMessage(data.error||"Unable to save");return}setSaved(true);setMessage(data.products+" products / "+data.offers+" offers approved. Reload before further edits.");}catch{setMessage("Unable to connect. Check the catalogue before retrying.");}finally{setBusy(false)}
 }
 return <div className="space-y-3"><EvidenceImport initial={initial}/><div className="rounded-xl border bg-white p-3 text-sm"><p>{rows.length} products · {rows.filter(ready).length} with required fields entered · {chosen.length} selected</p><p className="mt-1 text-xs">A permitted URL or entered identifier is not proof of product identity, accurate photography or usage rights. Check the actual items before approval.</p><button type="button" disabled={busy||saved} className="mt-2 underline" onClick={()=>{setSelected(rows.filter(ready).map(r=>r.id));setConfirm(false)}}>Select all with required fields entered</button></div>
 {rows.map(r=><article key={r.id} className="rounded-xl border bg-white p-3"><div className="flex items-start gap-3"><input aria-label={"Select "+r.name} type="checkbox" disabled={busy||saved||!ready(r)} checked={selected.includes(r.id)} onChange={e=>{setSelected(prev=>e.target.checked?[...prev,r.id]:prev.filter(x=>x!==r.id));setConfirm(false)}}/>{r.photo&&<a href={r.photo} target="_blank" rel="noreferrer"><img src={r.photo} alt={r.name} width={64} height={64} loading="lazy" className="h-16 w-16 rounded object-contain"/></a>}<div className="flex-1"><a href={"/products/"+r.id} className="font-semibold underline">{r.publicTitle}</a>{r.publicTitle!==r.name&&<p className="text-xs">Stored title: {r.name} · review provenance before editing.</p>}<p className="text-xs">{["Premium","Makeup deals","Standard"][r.group]} · {r.approved?"Previously approved":"Not approved"}</p><p className="text-xs break-all">Product ID: {r.id}</p><p className="text-xs">Parent: {photoLabel(r.photoState)}</p>{r.photo&&<p className="text-xs break-all">{r.photo}</p>}{r.photo&&r.variants.every(v=>v.photo)&&!merchantDistinctPhotos(r.photo,r.variants.map(v=>v.photo))&&<p className="text-xs text-red-700">Duplicate parent or shade photo URL. Supply distinct actual photos.</p>}{r.noActiveShade&&<p className="text-xs text-red-700">No active shades; edit product.</p>}</div></div>{(r.packRequired||r.pack)&&<PackEditor row={r}/>}<label className="mt-2 block text-xs">Actual brand<input className={field} maxLength={100} value={r.brand} disabled={r.unbranded} onChange={e=>update(r.id,x=>({...x,brand:e.target.value,unbranded:false}))}/></label><label className="mb-2 flex gap-2 text-xs"><input type="checkbox" checked={r.unbranded} onChange={e=>update(r.id,x=>({...x,unbranded:e.target.checked,brand:e.target.checked?"":x.brand}))}/> Genuinely unbranded (not unknown)</label>{r.variants.length?r.variants.map(v=><div className="mt-2 rounded border p-2" key={v.id}><p className="text-xs font-semibold">{v.name} · {photoLabel(v.photoState)}</p><p className="text-xs break-all">Offer ID: {v.id}</p>{v.photo&&<a href={v.photo} target="_blank" rel="noreferrer" className="flex gap-2 items-center text-xs break-all"><img src={v.photo} alt={r.name+" – "+v.name} width={64} height={64} loading="lazy" className="h-16 w-16 rounded object-contain"/><span>{v.photo}</span></a>}<Identifier value={v} onChange={val=>update(r.id,x=>({...x,variants:x.variants.map(z=>z.id===v.id?{...z,...val}:z)}))}/></div>):<Identifier value={r.base} onChange={base=>update(r.id,x=>({...x,base}))}/>}</article>)}
 <div className="sticky bottom-0 space-y-2 rounded-xl border bg-white p-3 shadow"><label className="flex gap-2 text-sm"><input type="checkbox" checked={confirm} disabled={busy||saved} onChange={e=>setConfirm(e.target.checked)}/> I checked the selected products: exact identity, accurate photographs with permission and required AI metadata if applicable, new condition, and genuine identifiers or confirmed absence.</label><button disabled={!confirm||!chosen.length||!chosen.every(ready)||busy||saved} className="rounded-lg bg-[#792845] px-4 py-2 text-white disabled:opacity-50" onClick={save}>{busy?"Saving…":"Approve "+chosen.length+" selected products"}</button>{message&&<p role="status" className="text-sm">{message}</p>}{saved&&<button className="underline text-sm" onClick={()=>location.reload()}>Reload catalogue</button>}</div></div>;
}


type EvidenceRow={productId:string;offerId:string;sku:string;expectedUpdatedAt:string;expectedVariantUpdatedAt:string;photo:string;brand:string;unbranded:boolean;gtin:string;mpn:string;noIdentifiers:boolean;condition:string;evidence:string;description:string;pack:string};
type Diff={productId:string;offerId:string;field:string;before:string;after:string};
const columns=["productId","offerId","sku","expectedUpdatedAt","expectedVariantUpdatedAt","product","shade","currentPhoto","currentBrand","missingFields","photo","brand","unbranded","gtin","mpn","noIdentifiers","condition","evidence","description","pack"];
const csvCell=(value:string)=>'"'+(/^[=+\-@\t\r]/.test(value)?"'"+value:value).replace(/"/g,'""')+'"';
function csvRows(text:string):string[][]{
 const out:string[][]=[];let row:string[]=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else quoted=false}else cell+=c;}
  else if(c==='"'&&cell===""){quoted=true}
  else if(c===","){row.push(cell);cell=""}
  else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell);if(row.some(Boolean))out.push(row);row=[];cell=""}
  else cell+=c;
 }
 if(quoted)throw Error("Unclosed CSV quote.");
 row.push(cell);if(row.some(Boolean))out.push(row);return out;
}
function EvidenceImport({initial}:{initial:Row[]}){
 const [input,setInput]=useState<EvidenceRow[]>([]),[diff,setDiff]=useState<Diff[]|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState(false),[applied,setApplied]=useState(false);
 const exportSheet=()=>{
  const rows=initial.flatMap(p=>{
   const brand=p.unbranded?"Confirmed unbranded":p.brand;
   const common=(offerId:string,sku:string,ver:string,shade:string,photo:string|null,missing:string[])=>[p.id,offerId,sku,p.expectedUpdatedAt,ver,p.publicTitle,shade,photo||"",brand,missing.join("; "),...Array(10).fill("")];
   const duplicate=p.photo&&p.variants.every(v=>v.photo)&&!merchantDistinctPhotos(p.photo,p.variants.map(v=>v.photo));
   const baseMissing=[...(p.packRequired&&!p.pack?["verified pack contents/classification"]:[]),...(duplicate?["duplicate parent/shade photo URL"]:[]),...(!p.photo?["parent photo: "+p.photoState]:[]),...(!p.unbranded&&!p.brand.trim()?["brand"]:[]),...(!p.variants.length&&!merchantIdentity(p.base,p.brand.trim())?["identifiers"]:[]),...(!p.approved?["approval/evidence"]:[])];
   return [...(baseMissing.length?[common(p.id,p.sku,"","",p.photo,baseMissing)]:[]),...p.variants.flatMap(v=>{const missing=[...(duplicate?["duplicate parent/shade photo URL"]:[]),...(!v.photo?["shade photo: "+v.photoState]:[]),...(!merchantIdentity(v,p.brand.trim())?["identifiers"]:[]),...(!p.approved?["approval/evidence"]:[])];return missing.length?[common(v.id,v.sku,v.expectedVariantUpdatedAt,v.name,v.photo,missing)]:[]})];
  });
  const data=[columns,...rows].map(r=>r.map(csvCell).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\ufeff"+data],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download="eclat-merchant-owner-input.csv";link.click();URL.revokeObjectURL(url);
 };
 async function read(file:File|undefined){
  setInput([]);setDiff(null);setConfirm(false);setMessage("");
  if(!file)return;
  try{
   if(file.size>200000)throw Error("CSV exceeds 200 KB.");
   const [header,...rows]=csvRows((await file.text()).replace(/^\ufeff/,""));
   if(!header||header.join(",")!==columns.join(","))throw Error("Use the downloaded template without changing its columns.");
   if(rows.length>200)throw Error("Maximum 200 rows.");
   const parsed=rows.map((row,i)=>{
    if(row.length!==columns.length)throw Error("Wrong column count at CSV row "+(i+2));
    const x=Object.fromEntries(columns.map((key,j)=>[key,row[j].trim()]));
    const p=initial.find(p=>p.id===x.productId),originalSku=x.offerId===p?.id?p?.sku:p?.variants.find(v=>v.id===x.offerId)?.sku;
    if(originalSku&&x.sku==="\x27"+originalSku)x.sku=originalSku;
    for(const k of ["unbranded","noIdentifiers"])if(x[k]&&!/^(yes|true|1|no|false|0)$/i.test(x[k]))throw Error("Invalid yes/no at CSV row "+(i+2));
    const yes=(k:string)=>/^(yes|true|1)$/i.test(x[k]);
    return {productId:x.productId,offerId:x.offerId,sku:x.sku,expectedUpdatedAt:x.expectedUpdatedAt,expectedVariantUpdatedAt:x.expectedVariantUpdatedAt,photo:x.photo,brand:x.brand,unbranded:yes("unbranded"),gtin:x.gtin,mpn:x.mpn,noIdentifiers:yes("noIdentifiers"),condition:x.condition,evidence:x.evidence,description:x.description,pack:x.pack};
   }).filter(x=>x.photo||x.brand||x.unbranded||x.gtin||x.mpn||x.noIdentifiers||x.condition||x.evidence||x.description||x.pack);
   if(!parsed.length)throw Error("No new evidence fields entered.");
   setInput(parsed);setMessage(parsed.length+" offer rows loaded. Preview before saving.");
  }catch(e){setMessage(e instanceof Error?e.message:"Unable to read CSV.")}
 }
 async function send(preview:boolean){
  setBusy(true);setMessage("");
  try{
   const res=await fetch("/api/products",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"merchantEvidence",preview,confirm:!preview&&confirm,rows:input})});
   const data=await res.json();if(!res.ok)throw Error(data.error||"Evidence validation failed.");
   setDiff(data.changes);setConfirm(false);
   if(!preview){setApplied(true);setMessage(data.products+" products updated and held for review. Reload before approving.");}
   else setMessage(data.changes.length+" field changes; nothing saved.");
  }catch(e){setDiff(null);setConfirm(false);setMessage(e instanceof Error?e.message:"Unable to connect. Reload before retrying.");}finally{setBusy(false)}
 }
 return <section className="rounded-xl border bg-white p-4 space-y-3"><h2 className="font-semibold">Owner evidence sheet</h2><p className="text-sm">Download only unresolved rows, keyed by exact product, offer and SKU. Add authorised photo URLs, actual brand, manufacturer identifiers or confirmed absence, condition, evidence notes and factual parent copy. Leave unknown fields blank and keep SKU, ID, version and GTIN columns formatted as text (leading zeroes matter). Saving evidence never approves a listing. For sets, use the pack editor below (or a valid manifest JSON in the pack column).</p><div className="flex flex-wrap gap-3 items-center"><button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={exportSheet} disabled={busy||applied}>Download missing evidence CSV</button><label className="text-sm">Import completed CSV<input className="block max-w-full text-xs mt-1" type="file" accept=".csv,text/csv" disabled={busy||applied} onChange={e=>void read(e.target.files?.[0])}/></label><button type="button" className="rounded-lg border px-3 py-2 text-sm" disabled={!input.length||busy||applied} onClick={()=>void send(true)}>Preview changes</button></div>{diff&&diff.length>0&&<div className="space-y-2"><div className="overflow-x-auto max-h-80 overflow-y-auto"><table className="w-full text-xs"><thead><tr><th>Offer</th><th>Field</th><th>Before</th><th>After</th></tr></thead><tbody>{diff.map((d,i)=><tr key={i} className="border-t"><td className="p-2 break-all">{d.offerId}</td><td className="p-2">{d.field}</td><td className="p-2 break-all">{d.before||"—"}</td><td className="p-2 break-all">{d.after||"—"}</td></tr>)}</tbody></table></div>{!applied&&<><label className="flex gap-2 text-sm"><input type="checkbox" checked={confirm} disabled={busy} onChange={e=>setConfirm(e.target.checked)}/>Save these changes; hold changed listings until separately approved.</label><button type="button" className="rounded-lg bg-[#792845] text-white px-3 py-2 text-sm disabled:opacity-50" disabled={!confirm||busy} onClick={()=>void send(false)}>Apply evidence</button></>}</div>}{message&&<p role="status" className="text-sm">{message}</p>}{applied&&<button className="underline text-sm" onClick={()=>location.reload()}>Reload review queue</button>}</section>
}

const packKinds:{value:PackKind;label:string}[]=[
 {value:"single",label:"Single product (not a set)"},
 {value:"manufacturer_set",label:"Manufacturer-packaged set or multipack"},
 {value:"retailer_multipack",label:"Retailer combines identical items"},
 {value:"retailer_bundle",label:"Retailer bundle with one main item and accessories"},
 {value:"retailer_set",label:"Retailer assortment, no main item"}
];
function PackEditor({row}:{row:Row}){
 const blank=():PackItem=>({name:"",quantity:1,size:"",shade:"",main:false});
 const [kind,setKind]=useState<PackKind| "">(row.pack?.kind||""),[shadeMode,setShadeMode]=useState<MerchantPack["shadeMode"]|"">(row.pack?.shadeMode||""),[items,setItems]=useState<PackItem[]>(row.pack?.items||[blank()]),[preview,setPreview]=useState(false),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[saved,setSaved]=useState(false);
 const pack=merchantPack({kind,shadeMode,items});
 const reset=()=>{setPreview(false);setConfirm(false);setMessage("")};
 const update=(i:number,v:Partial<PackItem>)=>{setItems(prev=>prev.map((item,index)=>index===i?{...item,...v}:item));reset()};
 async function send(dry:boolean){
  if(!pack)return;setBusy(true);setMessage("");
  try{
   const res=await fetch("/api/products",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"merchantEvidence",preview:dry,confirm:!dry&&confirm,rows:[{productId:row.id,offerId:row.id,sku:row.sku,expectedUpdatedAt:row.expectedUpdatedAt,pack}]})});
   const data=await res.json();if(!res.ok)throw Error(data.error||"Unable to validate pack.");
   if(dry){setPreview(data.changes.length>0);setConfirm(false);setMessage(data.changes.length?"Preview verified. Nothing saved.":"No changes.")}
   else{setSaved(true);setMessage("Pack evidence saved. Listing held for owner review; reload.")}
  }catch(e){reset();setMessage(e instanceof Error?e.message:"Unable to connect.");}finally{setBusy(false)}
 }
 return <details className="mt-3 rounded-lg border p-3"><summary className="cursor-pointer font-medium text-sm">Pack contents · {row.pack?"Entered":"Needs evidence"}</summary>{row.pack&&<p className="text-xs mt-2">{merchantPackDescription(row.pack)}</p>}
 <fieldset disabled={busy||saved} className="space-y-2 mt-2"><legend className="text-xs">Use actual packaging/supplier information only. Do not guess sizes or shades.</legend>
 <label className="block text-xs">Packaging type<select className={field} value={kind} onChange={e=>{setKind(e.target.value as PackKind|"");setItems(prev=>prev.map(i=>({...i,main:false})));reset()}}><option value="">Choose verified type</option>{packKinds.map(k=><option key={k.value} value={k.value}>{k.label}</option>)}</select></label>
 <label className="block text-xs">Shade contents<select className={field} value={shadeMode} onChange={e=>{setShadeMode(e.target.value as MerchantPack["shadeMode"]|"");reset()}}><option value="">Choose</option><option value="fixed">Fixed shades</option><option value="assorted">Assorted shades</option><option value="not_applicable">Not applicable</option></select></label>
 {items.map((item,i)=><div key={i} className="grid gap-2 sm:grid-cols-2 rounded border p-2"><label className="text-xs">Item name<input className={field} maxLength={150} value={item.name} onChange={e=>update(i,{name:e.target.value})}/></label><label className="text-xs">Quantity<input className={field} type="number" min={1} max={100} value={item.quantity} onChange={e=>update(i,{quantity:Number(e.target.value)})}/></label><label className="text-xs">Actual size/volume (optional)<input className={field} maxLength={80} value={item.size} onChange={e=>update(i,{size:e.target.value})}/></label><label className="text-xs">Actual shade (optional)<input className={field} maxLength={100} value={item.shade} onChange={e=>update(i,{shade:e.target.value})}/></label>{kind==="retailer_bundle"&&<label className="text-xs"><input type="checkbox" checked={item.main} onChange={e=>{setItems(prev=>prev.map((x,j)=>({...x,main:j===i&&e.target.checked})));reset()}}/> Main item</label>}{items.length>1&&<button className="text-xs underline text-left" type="button" onClick={()=>{setItems(prev=>prev.filter((_,j)=>i!==j));reset()}}>Remove item</button>}</div>)}
 <button type="button" className="text-xs underline" disabled={items.length>=50} onClick={()=>{setItems(prev=>[...prev,blank()]);reset()}}>Add another item</button>
 <p className="text-xs">For manufacturer sets use the set&apos;s identifiers; for a retailer multipack use the identical item&apos;s identifiers; for a retailer bundle use the main item&apos;s identifiers. For an assortment without a main product, do not invent identifiers.</p>
 {pack?<p className="text-xs">{merchantPackDescription(pack)}</p>:<p className="text-xs text-red-700">Complete the classification and valid item quantities. Multipacks must be identical; bundles must have exactly one main item.</p>}
 <button type="button" className="rounded border px-3 py-2 text-sm" disabled={!pack||busy||saved} onClick={()=>void send(true)}>Preview pack evidence</button>
 {preview&&<><label className="flex gap-2 text-xs"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I checked the actual pack; save this manifest and hold the listing.</label><button type="button" className="rounded bg-[#792845] text-white px-3 py-2 text-sm disabled:opacity-50" disabled={!confirm||busy} onClick={()=>void send(false)}>Save pack evidence</button></>}
 </fieldset>{message&&<p role="status" className="text-xs mt-2">{message}</p>}{saved&&<button type="button" className="text-xs underline" onClick={()=>location.reload()}>Reload</button>}</details>
}
