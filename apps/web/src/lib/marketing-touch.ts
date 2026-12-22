"use client";
const KEY="eclat_marketing_touch";
type Touch={source?:string;medium?:string;campaign?:string;content?:string;term?:string;campaignId?:string;adsetId?:string;adId?:string;landing:string;referrer?:string;fbclid?:string};
function tag(v:string|null){return v&&/^[A-Za-z0-9 _.-]{1,100}$/.test(v)?v:undefined}
function click(v:string|null){return v&&/^[A-Za-z0-9_-]{1,300}$/.test(v)?v:undefined}
function consent(){try{return localStorage.getItem("eclat_marketing_consent")==="yes"}catch{return false}}
function readCookie(key:string){return document.cookie.split("; ").find(s=>s.startsWith(key+"="))?.slice(key.length+1)}
function referringSource(host?:string){
 if(!host)return {};
 const matches=(domain:string)=>host===domain||host.endsWith("."+domain);
 const engines:[string,string,string][]=[
  ["chatgpt.com","chatgpt","ai"],["chat.openai.com","chatgpt","ai"],
  ["perplexity.ai","perplexity","ai"],["copilot.microsoft.com","copilot","ai"],
  ["claude.ai","claude","ai"],["gemini.google.com","gemini","ai"],
  ["google.com","google","organic"],["bing.com","bing","organic"],
  ["duckduckgo.com","duckduckgo","organic"],["yahoo.com","yahoo","organic"]
 ];
 const match=engines.find(([domain])=>matches(domain));
 return match?{source:match[1],medium:match[2]}:{source:host,medium:"referral"};
}
export function captureMarketingTouch(){
 if(typeof window==="undefined"||!consent())return null;
 try{
  const q=new URLSearchParams(location.search);
  const host=document.referrer?new URL(document.referrer).hostname.toLowerCase():undefined;
  const referrer=host&&host!==location.hostname&&/^[a-z0-9.-]{1,100}$/.test(host)?host:undefined;
  const old=JSON.parse(sessionStorage.getItem(KEY)||"null");
  const explicit=!!(q.get("utm_source")||q.get("utm_medium")||q.get("utm_campaign")||q.get("fbclid"));
  const inferred=!old&&referrer?referringSource(referrer):{};
  const t:Touch={...inferred,source:tag(q.get("utm_source"))||inferred.source,medium:tag(q.get("utm_medium"))||inferred.medium,
   campaign:tag(q.get("utm_campaign")),content:tag(q.get("utm_content")),term:tag(q.get("utm_term")),
   campaignId:tag(q.get("campaign_id")||q.get("utm_id")),adsetId:tag(q.get("adset_id")),adId:tag(q.get("ad_id")),
   landing:/^\/[A-Za-z0-9/_-]{0,200}$/.test(location.pathname)?location.pathname:"/",
   referrer:!old?referrer:undefined,fbclid:click(q.get("fbclid"))};
  const result={first:old?.first||t,last:explicit||!old?t:old.last,
   fbc:readCookie("_fbc")||(t.fbclid?"fb.1."+Date.now()+"."+t.fbclid:old?.fbc),fbp:readCookie("_fbp")||old?.fbp};
  sessionStorage.setItem(KEY,JSON.stringify(result));return result;
 }catch{return null}
}
