"use client";

import {useEffect,useState} from "react";
import Script from "next/script";

/** Env-gated GA4 + Meta Pixel — no scripts if IDs empty. */
export function PixelScripts() {
  const [choice,setChoice]=useState<string|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [ids,setIds]=useState({gaId:"",metaPixelId:""});
  useEffect(()=>{try{setChoice(localStorage.getItem("eclat_marketing_consent"))}catch{}setLoaded(true)},[]);
  useEffect(()=>{if(choice!=="yes")return;let active=true;fetch("/api/settings",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(active)setIds({gaId:/^G-[A-Z0-9]{4,20}$/.test(d.pixels?.gaId)?d.pixels.gaId:"",metaPixelId:/^[0-9]{5,30}$/.test(d.pixels?.metaPixelId)?d.pixels.metaPixelId:""})}).catch(()=>{});return()=>{active=false}},[choice]);
  function choose(value:string){try{localStorage.setItem("eclat_marketing_consent",value);if(value==="no"){sessionStorage.removeItem("eclat_marketing_touch");for(const name of ["_fbp","_fbc","_ga"])document.cookie=name+"=; Max-Age=0; path=/";}}catch{}if(choice==="yes"&&value==="no"){window.location.reload();return;}setChoice(value)}
  const gaId=choice==="yes"?ids.gaId:"";
  const metaId=choice==="yes"?ids.metaPixelId:"";

  return (
    <>
      {loaded && choice===null && <aside aria-label="Optional marketing cookies" className="fixed bottom-4 left-4 right-4 z-[100] mx-auto max-w-lg rounded-2xl border border-[#F0D6E0] bg-white p-4 shadow-lg"><p className="text-sm font-semibold">Your privacy choices</p><p className="mt-1 text-sm">Allow optional analytics and advertising cookies? Shopping works either way.</p><div className="mt-3 flex flex-wrap gap-2"><button className="rounded-full border px-4 py-2 text-sm" onClick={()=>choose("no")}>Decline</button><button className="rounded-full bg-[#A23C61] px-4 py-2 text-sm text-white" onClick={()=>choose("yes")}>Allow optional cookies</button></div></aside>}
      {loaded&&choice!==null&&<button type="button" onClick={()=>{if(choice==="yes")choose("no");else setChoice(null)}} className="fixed bottom-2 left-2 z-40 rounded-md bg-white px-2 py-1 text-xs shadow-sm">{choice==="yes"?"Disable marketing cookies":"Cookie choices"}</button>}
      {gaId ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}', { send_page_view: true });
            `}
          </Script>
        </>
      ) : null}
      {metaId ? (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${metaId}');
            fbq('track', 'PageView');
          `}
        </Script>
      ) : null}
    </>
  );
}
