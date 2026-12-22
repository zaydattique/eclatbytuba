"use client";

import {useEffect,useRef,useState} from "react";
import {responsiveImage} from "@/lib/responsive-image";

type Shade={id:string;name:string;imageUrl:string|null};
export function ProductGallery({images,name,productId,variants=[],initialShade,media=[]}:{images:string[];name:string;productId:string;variants?:Shade[];initialShade?:string;media?:{url:string;alt:string;caption:string;source:string}[]}){
 const [shade,setShade]=useState(initialShade||""),[index,setIndex]=useState(0),[failed,setFailed]=useState<string[]>([]);
 const zoom=useRef<HTMLDialogElement>(null);
 useEffect(()=>{setShade(initialShade||"");setIndex(0)},[initialShade,productId]);
 useEffect(()=>{
  const select=(event:Event)=>{const d=(event as CustomEvent).detail;if(d?.productId===productId&&!d.compact){setShade(d.shadeId||"");setIndex(0)}};
  const restore=()=>{setShade(new URL(window.location.href).searchParams.get("shade")||"");setIndex(0)};
  window.addEventListener("eclat-shade-selection",select);window.addEventListener("popstate",restore);
  return()=>{window.removeEventListener("eclat-shade-selection",select);window.removeEventListener("popstate",restore)}
 },[productId]);
 const selected=variants.find(v=>v.id===shade);
 const parent=images.filter(Boolean).map((url,i)=>({url,label:name+(i===0?" — product view":" — additional view "+(i+1))}));
 const options=selected?(selected.imageUrl?[{url:selected.imageUrl,label:name+" — "+selected.name},...parent]:parent):[...parent,...variants.flatMap(v=>v.imageUrl?[{url:v.imageUrl,label:name+" — "+v.name}]:[])];
 const list=options.filter((item,i)=>options.findIndex(x=>x.url===item.url)===i);
 const active=Math.min(index,Math.max(0,list.length-1)),photo=list[active],src=photo?.url;
 const usable=!!src&&!failed.includes(src);
 const missing=!!selected&&(!selected.imageUrl||failed.includes(selected.imageUrl));
 const move=(step:number)=>setIndex((active+step+list.length)%list.length);
 return <div className="min-w-0 space-y-2">
  <div className={"relative overflow-hidden rounded-[20px] bg-[#FFE8F0] "+(usable?"aspect-[5/4] sm:aspect-square":"h-40 sm:h-56")}>
    {usable?<button type="button" className="block h-full w-full cursor-zoom-in" aria-label={"Enlarge "+photo.label} onClick={()=>zoom.current?.showModal()}>
      <img src={responsiveImage(src,800)} srcSet={responsiveImage(src,800)!==src?[400,640,800,1200].map(w=>responsiveImage(src,w)+" "+w+"w").join(", "):undefined} sizes="(max-width: 767px) 94vw, 420px" onError={()=>setFailed(v=>[...v,src])} alt={media.find(m=>m.url===src)?.alt||photo.label} width={900} height={900} fetchPriority={active===0?"high":"auto"} className="h-full w-full object-contain"/>
      <span className="absolute bottom-2 right-2 rounded-full bg-white/95 px-3 py-2 text-xs font-semibold text-[#792845]">Zoom +</span>
    </button>:<div className="flex h-full flex-col items-center justify-center gap-1 px-4 text-center text-xs text-[#65535B]"><svg aria-hidden="true" viewBox="0 0 80 80" className="h-16 w-16" fill="none" stroke="#A23C61" strokeWidth="1.8"><path d="M16 27h48l-5 43H21Z" fill="#F8DCE4"/><path d="M29 27v-7a11 11 0 0 1 22 0v7"/><path d="M40 42c-10-9-18 3 0 15 18-12 10-24 0-15Z" fill="#C45C7A" stroke="none"/></svg><p>Product photo currently unavailable.</p></div>}
    {list.length>1&&<><button type="button" aria-label="Previous image" className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-xl shadow" onClick={()=>move(-1)}>‹</button><button type="button" aria-label="Next image" className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-xl shadow" onClick={()=>move(1)}>›</button></>}
  </div>
  {media.find(m=>m.url===src)?.caption&&<p className="text-xs text-[#65535B]">{media.find(m=>m.url===src)?.caption}</p>}
  {media.find(m=>m.url===src)?.source&&<p className="text-xs text-[#65535B]">Image source: {media.find(m=>m.url===src)?.source}</p>}
  {missing&&<p role="status" className="rounded-lg bg-[#FFF0F5] p-2 text-xs font-medium text-[#792845]">{selected.name}: shade-specific photo unavailable. {parent.length?"Other images show the general product, not this shade.":"Ask us for a shade photo before ordering."}</p>}
  {list.length>1&&<div aria-label="Choose product photo" className="flex gap-2 overflow-x-auto pb-1">{list.map((item,i)=><button key={item.url} type="button" aria-pressed={i===active} aria-label={item.label} onClick={()=>setIndex(i)} className={"h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 "+(i===active?"border-[#792845] ring-1 ring-[#792845]":"border-transparent")}>{!failed.includes(item.url)?<img src={responsiveImage(item.url,160)} loading="lazy" alt="" width={64} height={64} className="h-full w-full object-contain" onError={()=>setFailed(v=>[...v,item.url])}/>:<span className="text-[10px]">Unavailable</span>}</button>)}</div>}
  <dialog ref={zoom} aria-label="Enlarged product photo" className="m-auto max-h-[92dvh] w-[94vw] max-w-4xl overflow-auto rounded-2xl bg-[#FFFDF9] p-3 backdrop:bg-black/50" onClick={e=>{if(e.target===e.currentTarget)zoom.current?.close()}}>
    <div className="mb-2 flex items-center justify-between gap-2"><p className="text-sm font-semibold">{photo?.label}</p><button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border text-xl" onClick={()=>zoom.current?.close()} aria-label="Close enlarged image">×</button></div>
    {usable&&<img src={responsiveImage(src,1200)} alt={media.find(m=>m.url===src)?.alt||photo.label} className="mx-auto max-h-[76dvh] w-full object-contain" loading="lazy"/>}
  </dialog>
 </div>
}
