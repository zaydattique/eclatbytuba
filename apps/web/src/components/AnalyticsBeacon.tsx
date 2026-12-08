"use client";

import {captureMarketingTouch} from "@/lib/marketing-touch";
import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SESSION_KEY = "eclat_sid";
const START_KEY = "eclat_session_start";
const pendingMeta:{event:string;params:Record<string,unknown>;eventID:string}[]=[];
export function flushMeta(){const w=window as any;if(typeof w.fbq!=="function")return;for(const p of pendingMeta.splice(0))w.fbq("track",p.event,p.params,{eventID:p.eventID})}
let lastPage="";
export function trackPage(){try{if(localStorage.getItem("eclat_marketing_consent")!=="yes")return;}catch{return;}const page=location.pathname+location.search;if(page===lastPage)return;lastPage=page;trackEvent("page_view")}

function getSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = `s_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      sessionStorage.setItem(SESSION_KEY, id);
      sessionStorage.setItem(START_KEY, String(Date.now()));
    }
    return id;
  } catch {
    return `s_${Date.now()}`;
  }
}

function utm() {
  if (typeof window === "undefined") return {};
  const p = new URLSearchParams(window.location.search);
  return {
    source: p.get("utm_source") || undefined,
    medium: p.get("utm_medium") || undefined,
    campaign: p.get("utm_campaign") || undefined,
  };
}

function deviceType() {
  if (typeof navigator === "undefined") return "unknown";
  const ua = navigator.userAgent;
  if (/Mobi|Android/i.test(ua)) return "mobile";
  if (/Tablet|iPad/i.test(ua)) return "tablet";
  return "desktop";
}

export function trackEvent(
  type: string,
  props?: Record<string, unknown>,
  extra?: { durationMs?: number; engaged?: boolean }
) {
  if (typeof window === "undefined") return;
  try { if(localStorage.getItem("eclat_marketing_consent")!=="yes")return; } catch { return; }
  const touch=captureMarketingTouch();
  const sessionId = getSessionId();
  const eventId=type==="purchase"&&props?.orderId?"purchase_"+String(props.orderId):"evt_"+crypto.randomUUID();
  const payload = {
    consent:true,eventId,touch,
    type,
    sessionId,
    path: window.location.pathname,
    props,
    device: deviceType(),
    ...utm(),
    source:touch?.last?.source||utm().source,medium:touch?.last?.medium||utm().medium,campaign:touch?.last?.campaign||utm().campaign,
    ...extra,
  };
  try {
    // GA4
    const w = window as any;
    if (typeof w.gtag === "function") {
      w.gtag("event", type, props || {});
    }
    // Meta
    {
      const map:Record<string,string>={page_view:"PageView",view_item:"ViewContent",search:"Search",add_to_cart:"AddToCart",add_to_wishlist:"AddToWishlist",begin_checkout:"InitiateCheckout",purchase:"Purchase"};
      const event=map[type];
      if(event){const id=props?.variantId||props?.productId;const params={...(typeof props?.value==="number"?{value:props.value,currency:"PKR"}:{}),...(Array.isArray(props?.contentIds)?{content_ids:props.contentIds,content_type:"product"}:id?{content_ids:[String(id)],content_type:"product"}:{}),...(typeof props?.quantity==="number"?{num_items:props.quantity}:{})};if(type==="purchase"&&props?.orderId){const key="eclat_purchase_"+String(props.orderId);if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,"1")}if(typeof w.fbq==="function")w.fbq("track",event,params,{eventID:eventId});else if(pendingMeta.length<50)pendingMeta.push({event,params,eventID:eventId}); }
    }
  } catch {}
  // First-party
  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
    navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
  } else {
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  }
}

export function AnalyticsBeacon() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const engagedRef = useRef(false);

  useEffect(() => {
    trackPage();
    if(pathname==="/products"&&searchParams?.has("q"))trackEvent("search");

    const onEngage = () => {
      engagedRef.current = true;
    };
    window.addEventListener("scroll", onEngage, { once: true, passive: true });
    window.addEventListener("click", onEngage, { once: true });

    const start = Number(sessionStorage.getItem(START_KEY) || Date.now());

    const onLeave = () => {
      const durationMs = Date.now() - start;
      trackEvent("session_end", undefined, {
        durationMs,
        engaged: engagedRef.current || durationMs >= 10000,
      });
      if (engagedRef.current) {
        trackEvent("engagement", undefined, { durationMs });
      }
    };

    window.addEventListener("pagehide", onLeave);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("scroll", onEngage);
      window.removeEventListener("click", onEngage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams?.toString()]);

  return null;
}
