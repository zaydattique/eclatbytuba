import {siteConfig} from "./site";

// Only the store's public media and its existing Shopify catalogue CDN.
// This is URL validation, not an assertion of photographic accuracy or rights.
export function merchantPhotoUrl(value:unknown):string|null{
  if(typeof value!=="string"||!value||value.length>1000)return null;
  try{
    const u=new URL(value,siteConfig.url);
    if(u.protocol!=="https:"||u.username||u.password||u.hash)return null;
    if(u.origin===new URL(siteConfig.url).origin)
      return !u.search&&/^\/media\/(?:catalog|uploads)\/[a-zA-Z0-9._-]+\.(?:jpe?g|png|webp)$/i.test(u.pathname)?u.href:null;
    if(u.origin!=="https://cdn.shopify.com"||!/^\/s\/files\/1\/0765\/0679\/1981\/files\/[^/]+\.(?:jpe?g|png|webp)$/i.test(u.pathname))return null;
    if(u.search&& !/^\?v=\d+$/.test(u.search))return null;
    return u.href;
  }catch{return null}
}
export function validMerchantGtin(v:unknown):v is string{
  if(typeof v!=="string"||! /^(?:\d{8}|\d{12,14})$/.test(v)||/^0+$/.test(v))return false;
  const digits=[...v].map(Number),check=digits.pop();
  return (10-digits.reverse().reduce((s,n,i)=>s+n*(i%2===0?3:1),0)%10)%10===check;
}
