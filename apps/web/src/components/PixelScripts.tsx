"use client";

import {useEffect,useState} from "react";
import Script from "next/script";
import {flushMeta,trackPage,resetMarketingQueue,allowMarketing} from "./AnalyticsBeacon";
import {captureMarketingTouch} from "@/lib/marketing-touch";

/** Env-gated GA4 + Meta Pixel — no scripts if IDs empty. */
export function PixelScripts() {
  const [choice,setChoice]=useState<string|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [ids,setIds]=useState({gaId:"",metaPixelId:""});
  useEffect(()=>{try{setChoice(localStorage.getItem("eclat_marketing_consent"))}catch{}setLoaded(true)},[]);
  useEffect(()=>{if(choice!=="yes")return;allowMarketing();captureMarketingTouch();trackPage();let active=true;fetch("/api/settings",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(active)setIds({gaId:/^G-[A-Z0-9]{4,20}$/.test(d.pixels?.gaId)?d.pixels.gaId:"",metaPixelId:/^[0-9]{5,30}$/.test(d.pixels?.metaPixelId)?d.pixels.metaPixelId:""})}).catch(()=>{});return()=>{active=false}},[choice]);
  function choose(value:string){let stored=false;try{localStorage.setItem("eclat_marketing_consent",value);stored=true}catch{}if(value==="no"){resetMarketingQueue();const w=window as any;try{w.fbq?.("consent","revoke");w.gtag?.("consent","update",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});if(ids.gaId)w["ga-disable-"+ids.gaId]=true}catch{}try{for(const k of ["eclat_marketing_touch","eclat_sid","eclat_session_start"])sessionStorage.removeItem(k)}catch{}for(const raw of document.cookie.split(";")){const name=raw.trim().split("=")[0];if(/^(_fbp|_fbc|_ga(?:_.*)?)$/.test(name)){document.cookie=name+"=; Max-Age=0; path=/";document.cookie=name+"=; Max-Age=0; path=/; domain=eclatbytuba.store"}}if(choice==="yes"&&stored){window.location.reload();return}}setChoice(value==="yes"&&!stored?"no":value)}
  useEffect(()=>{const update=(event:StorageEvent)=>{if(event.key==="eclat_marketing_consent"&&event.newValue!=="yes"){resetMarketingQueue();const w=window as any;try{w.fbq?.("consent","revoke");w.gtag?.("consent","update",{analytics_storage:"denied",ad_storage:"denied"});if(ids.gaId)w["ga-disable-"+ids.gaId]=true}catch{}setChoice("no");window.location.reload()}};window.addEventListener("storage",update);return()=>window.removeEventListener("storage",update)},[ids.gaId]);
  useEffect(()=>{const ready=()=>flushMeta();window.addEventListener("eclat-meta-ready",ready);return()=>window.removeEventListener("eclat-meta-ready",ready)},[]);
  const gaId=choice==="yes"?ids.gaId:"";
  const metaId=choice==="yes"?ids.metaPixelId:"";

  return (
    <>
      {loaded && choice===null && <aside aria-label="Optional marketing cookies" className="fixed bottom-[max(.5rem,env(safe-area-inset-bottom))] left-2 right-2 z-[100] mx-auto max-w-sm rounded-xl border border-[#F0D6E0] bg-white p-2 shadow-md sm:left-auto"><p className="text-xs font-semibold">Optional analytics &amp; advertising cookies</p><p className="mt-0.5 text-xs text-[#65535B]">Shopping works either way. <a href="/privacy" className="underline">Privacy details</a></p><div className="mt-1.5 grid grid-cols-2 gap-2"><button className="min-h-11 rounded-lg border border-[#D8A3B4] bg-[#FFF8F6] px-2 text-xs font-semibold text-[#792845]" onClick={()=>choose("no")}>Decline</button><button className="min-h-11 rounded-lg border border-[#D8A3B4] bg-[#FFF8F6] px-2 text-xs font-semibold text-[#792845]" onClick={()=>choose("yes")}>Allow optional cookies</button></div></aside>}
      {loaded&&choice!==null&&<button type="button" onClick={()=>{if(choice==="yes")choose("no");else setChoice(null)}} className="mx-auto block min-h-11 rounded-md px-3 py-2 text-xs underline underline-offset-2">{choice==="yes"?"Disable marketing cookies":"Cookie choices"}</button>}
      {gaId ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              if (localStorage.getItem('eclat_marketing_consent') === 'yes') {
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}', { send_page_view: false, allow_google_signals: false, page_location: location.origin + location.pathname });
              gtag('event','page_view',{page_location:location.origin+location.pathname});
              }
            `}
          </Script>
        </>
      ) : null}
      {metaId ? (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            if (localStorage.getItem("eclat_marketing_consent") === "yes") {
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            if(localStorage.getItem('eclat_marketing_consent') !== 'yes') { fbq('consent','revoke'); } else { fbq('consent','grant'); fbq('init', '${metaId}'); }
            window.dispatchEvent(new Event('eclat-meta-ready'));
            }
          `}
        </Script>
      ) : null}
    </>
  );
}
