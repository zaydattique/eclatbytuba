import {siteConfig} from "@eclat/config";

// Published store policy: Rs 250, TCS Mon–Sat, estimated 1–4 working
// days across Pakistan (Punjab 1–2; other provinces 2–4).
// Do not invent a separate handling-time promise or return fee.
export const merchantReturnPolicy={"@type":"MerchantReturnPolicy",applicableCountry:"PK",returnPolicyCategory:"https://schema.org/MerchantReturnFiniteReturnWindow",merchantReturnDays:7,merchantReturnLink:siteConfig.url+"/returns"};
export const merchantShippingDetails={"@type":"OfferShippingDetails",shippingRate:{"@type":"MonetaryAmount",value:250,currency:"PKR"},shippingDestination:{"@type":"DefinedRegion",addressCountry:"PK"},deliveryTime:{"@type":"ShippingDeliveryTime",businessDays:{"@type":"OpeningHoursSpecification",dayOfWeek:["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map(d=>"https://schema.org/"+d)},transitTime:{"@type":"QuantitativeValue",minValue:1,maxValue:4,unitCode:"DAY"}}};
export function validGtin(v:unknown):v is string{
  if(typeof v!=="string"||! /^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(v)||/^0+$/.test(v))return false;
  const digits=[...v].map(Number),check=digits.pop();
  return (10-digits.reverse().reduce((s,n,i)=>s+n*(i%2===0?3:1),0)%10)%10===check;
}
export function verifiedIdentity(metadata:any,variantId?:string){
  if(metadata?.discoveryApproved!==true)return {};
  const brand=typeof metadata.brand==="string"?metadata.brand.trim():"";
  const m=metadata.merchant;
  const id=m?.approved===true?(variantId?m.variants?.[variantId]:m):null;
  const gtin=validGtin(id?.gtin)?id.gtin:null;
  const mpn=typeof id?.mpn==="string"&&id.mpn.trim()&&id.mpn.length<=70?id.mpn.trim():null;
  return {...(brand&&brand.length<=100?{brand:{"@type":"Brand",name:brand}}:{}),...(gtin?{["gtin"+gtin.length]:gtin}:{}),...(mpn?{mpn}:{}),...(id&&m.condition==="new"?{itemCondition:"https://schema.org/NewCondition"}:{})};
}
