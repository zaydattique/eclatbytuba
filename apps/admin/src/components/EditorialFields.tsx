"use client";
import type {ProductEditorial} from "@eclat/db";
export function EditorialFields({value,onChange,images=[]}:{value:ProductEditorial;onChange:(v:ProductEditorial)=>void;images?:string[]}){
 const patch=<K extends keyof ProductEditorial>(key:K,v:ProductEditorial[K])=>onChange({...value,[key]:v});
 const input="mt-1 w-full rounded border p-2 text-sm";
 return <div className="space-y-3">
  <label className="block text-sm">Visible heading<input className={input} maxLength={200} value={value.heading} onChange={e=>patch("heading",e.target.value)}/></label>
  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value.indexable} onChange={e=>patch("indexable",e.target.checked)}/>Allow search indexing</label>
  {(["sections","faqs","links"] as const).map(key=><fieldset key={key} className="rounded border p-2"><legend className="font-semibold">{{sections:"Content and comparisons",faqs:"FAQs",links:"Related internal links"}[key]}</legend>
   {value[key].map((row,i)=>{const fields=key==="sections"?["heading","body"]:key==="faqs"?["question","answer"]:["path","label"];return <div key={i} className="my-2 rounded bg-[#FFF8F4] p-2">{fields.map(field=><label key={field} className="block text-xs capitalize">{field}<textarea className={input} maxLength={field==="body"?8000:field==="answer"?3000:250} value={String((row as unknown as Record<string,string>)[field]||"")} onChange={e=>patch(key,value[key].map((r,n)=>n===i?{...r,[field]:e.target.value}:r) as never)}/></label>)}<button type="button" className="text-xs underline" onClick={()=>patch(key,value[key].filter((_,n)=>n!==i) as never)}>Remove</button></div>})}
   <button type="button" className="rounded border px-2 py-1 text-sm" onClick={()=>patch(key,[...value[key],key==="sections"?{heading:"",body:""}:key==="faqs"?{question:"",answer:""}:{path:"",label:""}] as never)}>Add</button>
  </fieldset>)}
  {!!images.length&&<fieldset className="rounded border p-2"><legend className="font-semibold">Image descriptions</legend>{[...new Set(images)].map(url=>{const m=value.media.find(x=>x.url===url)||{url,alt:"",caption:"",source:""};return <div key={url} className="my-2 border-b pb-2"><p className="break-all text-xs">{url}</p>{(["alt","caption","source"] as const).map(k=><label key={k} className="block text-xs capitalize">{k}<input className={input} value={m[k]} onChange={e=>patch("media",[...value.media.filter(x=>x.url!==url),{...m,[k]:e.target.value}])}/></label>)}</div>})}</fieldset>}
 </div>
}
