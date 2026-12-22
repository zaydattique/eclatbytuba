import {NextResponse} from "next/server";
import {getProducts,computeOrderTotals,getPlannerConfig} from "@eclat/db";
export const dynamic="force-dynamic";
export async function GET(){
 try{
  const [products,config]=await Promise.all([getProducts(),getPlannerConfig()]);
  const items=products.filter(p=>p.isActive&&p.trackInventory).flatMap(p=>{
   const meta=p.metadata as any;
   if(!p.variants.length&&Array.isArray(meta?.variants)&&meta.variants.length)return [];
   const variants=p.variants.length?p.variants.filter(v=>v.isActive&&v.inventory>0):[null];
   return variants.flatMap(v=>{
    const price=Number(v?.price??p.price),stock=v?.inventory??p.inventory;
    if(stock<1||!Number.isFinite(price)||price<=0||!p.category?.isActive)return [];
    const fact=meta?.editorial?.shadeFacts?.find((f:{id:string})=>f.id===v?.id);
    return [{productId:p.id,variantId:v?.id??null,slug:p.slug,name:p.name,shade:v?.name??null,
     category:p.category.slug,categoryName:p.category.name,price,
     image:v?.imageUrl||p.images[0]||null,imageKind:v?.imageUrl?"shade":p.images[0]?"product":null,finish:typeof fact?.finish==="string"?fact.finish:""}];
   });
  });
  return NextResponse.json({items,config,shipping:computeOrderTotals([1]).shippingCost/100,asOf:new Date().toISOString(),ordering:process.env.COD_CHECKOUT_ENABLED==="true"},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Catalogue unavailable."},{status:503,headers:{"Cache-Control":"no-store"}})}
}
