"use client";
import {useEffect,useState} from "react";
import {usePathname,useSearchParams} from "next/navigation";
export function NavigationFeedback(){
 const pathname=usePathname(),query=useSearchParams().toString();
 const [pending,setPending]=useState(false);
 useEffect(()=>{setPending(false)},[pathname,query]);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>;
  const clear=()=>{clearTimeout(timer);setPending(false)};
  const start=(e:MouseEvent)=>{
   if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!(e.target instanceof Element))return;
   const a=e.target.closest<HTMLAnchorElement>("a[href]");
   if(!a||a.download||a.target&&a.target!=="_self"||a.dataset.homeAction==="quick"||a.getAttribute("aria-label")?.startsWith("Quick shop "))return;
   const url=new URL(a.href);
   if(url.origin!==location.origin||url.pathname===location.pathname&&(url.search===location.search||url.searchParams.has("shade")))return;
   setPending(true);clearTimeout(timer);timer=setTimeout(clear,12000);
  };
  document.addEventListener("click",start,true);window.addEventListener("pageshow",clear);window.addEventListener("popstate",clear);
  return()=>{clearTimeout(timer);document.removeEventListener("click",start,true);window.removeEventListener("pageshow",clear);window.removeEventListener("popstate",clear)};
 },[]);
 return <div role="status" aria-live="polite" className={pending?"fixed inset-x-0 top-0 z-[70] pointer-events-none":"sr-only"}>{pending&&<><div aria-hidden="true" className="h-1 bg-[#C45C7A] motion-safe:animate-pulse"/><span className="sr-only">Opening page…</span></>}</div>
}
