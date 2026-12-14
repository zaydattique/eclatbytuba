"use client";
import {captureMarketingTouch} from "@/lib/marketing-touch";
import {hasMarketingConsent,safeMarketingProps,safeMarketingPath,claimPurchase} from "@/lib/analytics-privacy";
import {useEffect,useRef} from "react";
import {usePathname,useSearchParams} from "next/navigation";
const SESSION_KEY="eclat_sid",START_KEY="eclat_session_start";
const metaNames:Record<string,string>={page_view:"PageView",view_item:"ViewContent",search:"Search",add_to_cart:"AddToCart",add_to_wishlist:"AddToWishlist",begin_checkout:"InitiateCheckout",purchase:"Purchase"};
const pendingMeta:{event:string;params:Record<string,unknown>;eventID:string}[]=[];
const purchaseMemory=new Set<string>();
let lastPage="",memorySession="",memoryStart=0,denied=false;
function consent(){try{return !denied&&hasMarketingConsent(window.localStorage)}catch{return false}}
function session(){try{return window.sessionStorage}catch{return undefined}}
export function allowMarketing(){denied=false}
export function resetMarketingQueue(){denied=true;pendingMeta.length=0;lastPage="";memorySession="";memoryStart=0}
export function flushMeta(){if(!consent()){resetMarketingQueue();return}const w=window as any;if(typeof w.fbq!=="function")return;for(const p of pendingMeta.splice(0))w.fbq("track",p.event,p.params,{eventID:p.eventID})}
export function trackPage(){if(!consent())return;const page=location.pathname+location.search;if(page===lastPage)return;lastPage=page;trackEvent("page_view")}
function getSessionId(){if(!memorySession){try{memorySession=session()?.getItem(SESSION_KEY)||""}catch{}if(!memorySession)memorySession="s_"+Date.now()+"_"+Math.random().toString(36).slice(2,9);memoryStart=Date.now();try{session()?.setItem(SESSION_KEY,memorySession);session()?.setItem(START_KEY,String(memoryStart))}catch{}}return memorySession}
function deviceType(){const ua=navigator.userAgent;return /Mobi|Android/i.test(ua)?"mobile":/Tablet|iPad/i.test(ua)?"tablet":"desktop"}
export function trackEvent(type:string,props?:Record<string,unknown>,extra?:{durationMs?:number;engaged?:boolean}){
 if(typeof window==="undefined"||!consent())return;
 if(!Object.hasOwn(metaNames,type)&&!["session_end","engagement","whatsapp_click"].includes(type))return;
 const safe=safeMarketingProps(type,props);
 if(type==="purchase"&&(!safe.orderId||!claimPurchase(safe.orderId,purchaseMemory,session())))return;
 const touch=captureMarketingTouch(),sessionId=getSessionId(),path=safeMarketingPath(location.pathname);
 const eventId=type==="purchase"?"purchase_"+safe.orderId:"evt_"+crypto.randomUUID();
 const payload={consent:true,eventId,touch,type,sessionId,path,props:safe,device:deviceType(),source:touch?.last?.source,medium:touch?.last?.medium,campaign:touch?.last?.campaign,...extra};
 try{
  const w=window as any;
  if(typeof w.gtag==="function")w.gtag("event",type,{page_location:location.origin+path,...(safe.value!==undefined?{value:safe.value,currency:"PKR"}:{}),...(safe.orderId?{transaction_id:safe.orderId}:{}),...(safe.contentIds?.length?{items:safe.contentIds.map(item_id=>({item_id}))}:{}),...(safe.quantity?{quantity:safe.quantity}:{})});
  const event=metaNames[type];
  if(event){const params={...(safe.value!==undefined?{value:safe.value,currency:"PKR"}:{}),...(safe.contentIds?.length?{content_ids:safe.contentIds,content_type:"product"}:{}),...(safe.quantity?{num_items:safe.quantity}:{})};if(typeof w.fbq==="function")w.fbq("track",event,params,{eventID:eventId});else if(pendingMeta.length<50)pendingMeta.push({event,params,eventID:eventId})}
 }catch{}
 if(type==="purchase")return; // Revenue and CAPI Purchase are sourced from the committed order, never this public endpoint.
 const body=JSON.stringify(payload);
 try{if(navigator.sendBeacon&&navigator.sendBeacon("/api/analytics",new Blob([body],{type:"application/json"})))return;void fetch("/api/analytics",{method:"POST",headers:{"Content-Type":"application/json"},body,keepalive:true}).catch(()=>{})}catch{}
}
export function AnalyticsBeacon(){
 const pathname=usePathname(),searchParams=useSearchParams(),engagedRef=useRef(false);
 useEffect(()=>{
  trackPage();if(pathname==="/products"&&searchParams?.has("q"))trackEvent("search");engagedRef.current=false;
  const engage=()=>{engagedRef.current=true};window.addEventListener("scroll",engage,{once:true,passive:true});window.addEventListener("click",engage,{once:true});
  const leave=()=>{if(!consent())return;let start=memoryStart||Date.now();try{start=Number(session()?.getItem(START_KEY)||start)}catch{}const durationMs=Math.max(0,Date.now()-start);trackEvent("session_end",undefined,{durationMs,engaged:engagedRef.current||durationMs>=10000});if(engagedRef.current)trackEvent("engagement",undefined,{durationMs})};
  window.addEventListener("pagehide",leave);return()=>{window.removeEventListener("pagehide",leave);window.removeEventListener("scroll",engage);window.removeEventListener("click",engage)}
 },[pathname,searchParams?.toString()]);
 return null;
}
