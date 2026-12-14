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

export type MerchantIdentity={gtin:string;mpn:string;noIdentifiers:boolean};
export function merchantIdentity(value:unknown,brand:string):MerchantIdentity|null{
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const v=value as Record<string,unknown>;
  const gtin=typeof v.gtin==="string"?v.gtin.trim():"",mpn=typeof v.mpn==="string"?v.mpn.trim():"";
  const noIdentifiers=v.noIdentifiers===true;
  if((gtin&&!validMerchantGtin(gtin))||(mpn&&(!brand||mpn.length>70||/[<>]/.test(mpn))))return null;
  if(noIdentifiers?!!(gtin||mpn):!(gtin||mpn))return null;
  return {gtin,mpn,noIdentifiers};
}
export function merchantBrand(metadata:unknown):string|null{
  if(!metadata||typeof metadata!=="object"||Array.isArray(metadata))return null;
  const m=metadata as Record<string,unknown>;
  if(typeof m.brand!=="string"||m.brand.length>100||/[<>]/.test(m.brand))return null;
  const brand=m.brand.trim();
  return m.unbranded===true?(brand?null:""):(brand||null);
}
export function merchantOfferDescription(description:string,shade:string|null):string{
  return (shade? "Selected shade: "+shade+". This offer is for the selected shade only. "+description:description).slice(0,5000);
}

export function merchantDistinctPhotos(parent:unknown,shades:unknown[]):boolean{
  const photos=[parent,...shades].map(merchantPhotoUrl);
  return photos.every(Boolean)&&new Set(photos).size===photos.length;
}

export function merchantPublicTitle(slug:string,name:string):string{
  if(slug==="4-rhode-lip-peptide")return "Rhode Lip Peptide Set of 4";
  return String(name).replace(/\s*\(100% Original\)\s*Imported/gi,"").replace(/\b100%\s+original\b/gi,"").trim().replace(/\bBeauty Kit\b/gi,"Makeup Deal").replace(/\bGlam Kit\b/gi,"Glam Deal").replace(/\bGlam Bundle\b/gi,"Glam Deal").replace(/\bUltimate Makeup Bundle\b/gi,"Ultimate Makeup Deal");
}
