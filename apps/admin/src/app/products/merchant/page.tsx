import {requirePage} from "@/lib/access";
import {getAdminProducts} from "@/lib/data";
import {merchantPhotoUrl,validMerchantGtin,merchantPublicTitle,merchantPack,merchantPackRequired} from "@eclat/config";
import {notFound} from "next/navigation";
import Link from "next/link";
import {MerchantBatch} from "./MerchantBatch";
export const dynamic="force-dynamic";
export default async function MerchantPage(){
 const owner=await requirePage("/products");if(owner.role!=="SUPER_ADMIN")notFound();
 const premium=new Set(["rhode-lip-tint","4-rhode-lip-peptide","kiko-3d-hydra-lipgloss","3-givenchy-rouge-grain-lipstick-set","givenchy-matte-lipstick-nude"]);
 const group=(p:any)=>premium.has(p.slug)||p.category?.slug==="premium"?0:p.category?.slug==="cosmetic-kits"?1:2;
 const ident=(m:any,barcode?:unknown)=>({gtin:typeof m?.gtin==="string"?m.gtin:validMerchantGtin(barcode)?barcode:"",mpn:typeof m?.mpn==="string"?m.mpn:"",noIdentifiers:m?.noIdentifiers===true});
 const photoState=(value:unknown)=>typeof value!=="string"||!value.trim()?"missing" as const:merchantPhotoUrl(value)?"allowed" as const:"rejected" as const;
 const rows=(await getAdminProducts()).filter(p=>p.isActive).sort((a,b)=>group(a)-group(b)||a.name.localeCompare(b.name)).map((p:any)=>{
  const m=p.metadata||{},merchant=m.merchant||{},variants=p.variants.filter((v:any)=>v.isActive);
  return {id:p.id,sku:p.sku||"",name:p.name,publicTitle:merchantPublicTitle(p.slug,p.name),slug:p.slug,group:group(p),expectedUpdatedAt:new Date(p.updatedAt).toISOString(),pack:merchantPack(m.pack),packRequired:merchantPackRequired(p),brand:typeof m.brand==="string"?m.brand:"",unbranded:m.unbranded===true,approved:m.discoveryApproved===true&&merchant.approved===true,photo:merchantPhotoUrl(p.images[0]),photoState:photoState(p.images[0]),base:ident(merchant,p.barcode),variants:variants.map((v:any)=>({id:v.id,sku:v.sku||"",expectedVariantUpdatedAt:new Date(v.updatedAt).toISOString(),name:v.name,photo:merchantPhotoUrl(v.imageUrl),photoState:photoState(v.imageUrl),...ident(merchant.variants?.[v.id])})),noActiveShade:!!p.variants.length&&!variants.length};
 });
 return <main><Link href="/products" className="text-sm underline">Back to products</Link><h1 className="mt-3 text-2xl font-semibold">Bulk Merchant review</h1><p className="my-2 text-sm">Review actual photos, brand, condition and identifiers in one place. Select only checked products; premium and makeup deals appear first. No stock or price changes.</p><MerchantBatch initial={rows}/></main>;
}
