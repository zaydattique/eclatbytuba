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

export type PackKind="single"|"manufacturer_set"|"retailer_multipack"|"retailer_bundle"|"retailer_set";
export type PackItem={name:string;quantity:number;size:string;shade:string;main:boolean};
export type MerchantPack={kind:PackKind;items:PackItem[];shadeMode:"fixed"|"assorted"|"not_applicable"};
export function merchantPack(value:unknown):MerchantPack|null{
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const p=value as Record<string,unknown>;
  if(typeof p.kind!=="string"||typeof p.shadeMode!=="string"||!["single","manufacturer_set","retailer_multipack","retailer_bundle","retailer_set"].includes(p.kind)||
     !["fixed","assorted","not_applicable"].includes(p.shadeMode)||!Array.isArray(p.items)||!p.items.length||p.items.length>50)return null;
  const items:PackItem[]=[];
  const validText=(x:unknown,max:number)=>typeof x==="string"&&x.length<=max&&!/[<>\u0000-\u001f]/.test(x);
  for(const item of p.items){
    if(!item||typeof item!=="object"||!validText(item.name,150)||!item.name.trim()||
       !Number.isInteger(item.quantity)||item.quantity<1||item.quantity>100||
       !validText(item.size,80)||!validText(item.shade,100)||typeof item.main!=="boolean")return null;
    items.push({name:item.name.trim(),quantity:item.quantity,size:item.size.trim(),shade:item.shade.trim(),main:item.main});
  }
  const count=items.reduce((sum,i)=>sum+i.quantity,0),main=items.filter(i=>i.main);
  if(count>100)return null;
  if(p.kind==="single"&&(count!==1||main.length))return null;
  if(p.kind!=="single"&&count<2)return null;
  if(p.kind==="retailer_multipack"&&(items.length!==1||main.length||p.shadeMode==="assorted"))return null;
  if(p.kind==="retailer_bundle"&&(items.length<2||main.length!==1||main[0].quantity!==1))return null;
  if(p.kind!=="retailer_bundle"&&main.length)return null;
  return {kind:p.kind as PackKind,items,shadeMode:p.shadeMode as MerchantPack["shadeMode"]};
}
export function merchantPackRequired(product:{name:string;slug:string;category?:{slug:string}|null}):boolean{
  return product.category?.slug==="cosmetic-kits"||/\b(?:sets?|kits?|bundles?|deals?|packs?|multipacks?)\b/i.test(product.name.replace(/-/g," "))||product.slug==="4-rhode-lip-peptide";
}
export function merchantPackAttributes(pack:MerchantPack|null):{multipack?:number;is_bundle?:true}{
  if(pack?.kind==="retailer_multipack")return {multipack:pack.items[0].quantity};
  if(pack?.kind==="retailer_bundle")return {is_bundle:true};
  return {};
}
export function merchantPackDescription(pack:MerchantPack|null):string{
  if(!pack)return "";
  const contents=pack.items.map(i=>i.quantity+" × "+i.name+(i.size?" ("+i.size+")":"")+(i.shade?" – "+i.shade:"")).join("; ");
  return "Includes: "+contents+"."+(pack.shadeMode==="assorted"?" Shades are assorted.":pack.shadeMode==="fixed"?" Shades are fixed.":"");
}
export function merchantListingDescription(description:string,shade:string|null,pack:MerchantPack|null):string{
  const contents=merchantPackDescription(pack);
  return merchantOfferDescription((contents?contents+" ":"")+description,shade);
}
