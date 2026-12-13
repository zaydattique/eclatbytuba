import {NextRequest,NextResponse} from "next/server";
import {prisma,getProducts,getProductById,createProduct,CheckoutError,Prisma} from "@eclat/db";
import {merchantPhotoUrl} from "@eclat/config";
import {requireAdminSession} from "@/lib/access";
const bad=(message:string):never=>{throw new CheckoutError(message);};
function price(v:unknown){if((typeof v!=="string"&&typeof v!=="number")||String(v).trim()===""||!/^\d{1,8}(?:\.\d{1,2})?$/.test(String(v))||Number(v)<=0)throw new CheckoutError("Enter a valid PKR price.");return Number(v);}
function stock(v:unknown){if((typeof v!=="string"&&typeof v!=="number")||!/^\d{1,6}$/.test(String(v)))throw new CheckoutError("Enter verified stock as a nonnegative whole number.");return Number(v);}
function version(v:unknown){if(typeof v!=="string"||!Number.isFinite(Date.parse(v)))throw new CheckoutError("Reload the product before editing.",409);return new Date(v);}
function name(v:unknown){if(typeof v!=="string"||!v.trim()||v.length>200)throw new CheckoutError("Invalid product name.");return v.trim();}
function images(v:unknown):string[]{if(!Array.isArray(v)||v.length>30||v.some(x=>typeof x!=="string"||x.length>1000||(!x.startsWith("https://")&&!x.startsWith("/media/"))))throw new CheckoutError("Invalid image URLs.");return v;}
function seoText(v:unknown,max:number){if(typeof v!=="string"||v.length>max||/[<>]/.test(v)||/100\s*%\s*original/i.test(v))throw new CheckoutError("Check SEO text length and wording.");return v.trim();}
function description(v:unknown){if(typeof v!=="string"||v.length>10000)throw new CheckoutError("Invalid description.");return v;}
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const verifiedPhoto=(v:unknown)=>!!merchantPhotoUrl(v);
function identifier(v:unknown){if(!record(v))bad("Enter product identifiers.");const row=v as Record<string,unknown>;const gtin=typeof row.gtin==="string"?row.gtin.trim():"",mpn=typeof row.mpn==="string"?row.mpn.trim():"";if(gtin){if(!/^(?:\d{8}|\d{12,14})$/.test(gtin)||/^0+$/.test(gtin))bad("Invalid GTIN.");const digits=[...gtin].map(Number),check=digits.pop();if((10-digits.reverse().reduce((sum,d,i)=>sum+d*(i%2===0?3:1),0)%10)%10!==check)bad("GTIN checksum is invalid.");}if(mpn.length>70||/[<>]/.test(mpn))bad("Invalid MPN.");const noIdentifiers=row.noIdentifiers===true;if(noIdentifiers&&(gtin||mpn))bad("Choose either verified identifiers or confirmed absence, not both.");return {gtin,mpn,noIdentifiers}}
function fail(e:unknown){return e instanceof CheckoutError?NextResponse.json({error:e.message},{status:e.status}):e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2034"?NextResponse.json({error:"Stock or product changed. Reload before saving."},{status:409}):NextResponse.json({error:"Unable to save product."},{status:500});}
export async function GET(req:NextRequest){
 const actor=await requireAdminSession(req);if(!actor)return NextResponse.json({error:"Unauthorized"},{status:401});
 try{const id=req.nextUrl.searchParams.get("id");if(id){const product=await getProductById(id);return product?NextResponse.json({product,canApproveDiscovery:actor.role==="SUPER_ADMIN"},{headers:{"Cache-Control":"no-store"}}):NextResponse.json({error:"Product not found"},{status:404});}
 return NextResponse.json({products:await getProducts({activeOnly:false})},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Unable to load products"},{status:503});}
}
export async function POST(req:NextRequest){
 if(!await requireAdminSession(req))return NextResponse.json({error:"Unauthorized"},{status:401});
 try{const b=await req.json();if(typeof b.slug!=="string"||! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(b.slug)||b.slug.length>180)bad("Invalid slug.");
 const product=await createProduct({name:name(b.name),slug:b.slug,description:description(b.description||""),price:price(b.price),compareAtPrice:b.compareAtPrice?price(b.compareAtPrice):null,inventory:stock(b.inventory??0),categoryId:typeof b.categoryId==="string"?b.categoryId:undefined,isActive:b.isActive===true,isFeatured:b.isFeatured===true,images:images(b.images??[])});
 return NextResponse.json({product},{status:201});
 }catch(e){return fail(e);}
}
export async function PUT(req:NextRequest){
 const actor=await requireAdminSession(req);if(!actor)return NextResponse.json({error:"Unauthorized"},{status:401});
 try{
 const b=await req.json();if(typeof b.id!=="string")bad("Product ID required.");
 const expected=version(b.expectedUpdatedAt);
 const product=await prisma.$transaction(async tx=>{
   const p=await tx.product.findUnique({where:{id:b.id},include:{variants:true}});if(!p)throw new CheckoutError("Product not found.",404);
   if(b.slug!==p.slug)bad("Existing product URLs are locked during migration.");
   if(p.updatedAt.getTime()!==expected.getTime())throw new CheckoutError("Product or stock changed. Reload before saving.",409);
   if(!Array.isArray(b.variants)||b.variants.length!==p.variants.length||new Set(b.variants.map((v:{id:string})=>v.id)).size!==p.variants.length)bad("Reload the shade list.");
   for(const v of b.variants){
     const original=p.variants.find(x=>x.id===v.id);if(!original)bad("Unknown shade.");
     const result=await tx.productVariant.updateMany({where:{id:v.id,productId:p.id,updatedAt:version(v.expectedUpdatedAt)},data:{inventory:stock(v.inventory),price:v.price===""||v.price===null?null:price(v.price),...(v.imageUrl!==undefined?{imageUrl:v.imageUrl?images([v.imageUrl])[0]:null}:{})}});
     if(result.count!==1)throw new CheckoutError("Shade stock changed. Reload before saving.",409);
   }
   if(b.categoryId!==undefined&&b.categoryId!==null&&(typeof b.categoryId!=="string"||!await tx.category.findUnique({where:{id:b.categoryId}})))bad("Unknown collection.");
   const metadata:Prisma.JsonObject=p.metadata&&typeof p.metadata==="object"&&!Array.isArray(p.metadata)?{...p.metadata}:{};if(b.seoTitle!==undefined)metadata.customSeoTitle=seoText(b.seoTitle,85);if(b.seoDescription!==undefined)metadata.customSeoDescription=seoText(b.seoDescription,160);
   const nextImages=images(b.images),nextName=name(b.name);
   const identityChanged=nextName!==p.name||JSON.stringify(nextImages)!==JSON.stringify(p.images)||p.variants.some(v=>{const incoming=b.variants.find((x:{id:string})=>x.id===v.id);return incoming?.imageUrl!==undefined&&(incoming.imageUrl||null)!==v.imageUrl});
   if(identityChanged){metadata.discoveryApproved=false;if(record(metadata.merchant))metadata.merchant={...metadata.merchant,approved:false} as Prisma.JsonObject;}
   if(b.discovery!==undefined){
     if(actor.role!=="SUPER_ADMIN")throw new CheckoutError("Only the store owner can approve product identity.",403);
     const d=b.discovery;
     if(!record(d)||typeof d.approved!=="boolean"||typeof d.merchantApproved!=="boolean"||typeof d.brand!=="string"||d.brand.length>100||/[<>]/.test(d.brand))bad("Invalid discovery approval.");
     if(d.merchantApproved&&!d.approved)bad("Approve factual product identity first.");
     const active=p.variants.filter(v=>v.isActive);
     const ids:Record<string,{gtin:string;mpn:string;noIdentifiers:boolean}>={};
     let base={gtin:"",mpn:"",noIdentifiers:false};
     if(d.approved){
       if(p.variants.length&&!active.length)bad("No active shade to approve.");
       if((!String(d.brand).trim()&&d.unbranded!==true)||(!!String(d.brand).trim()&&d.unbranded===true)||!verifiedPhoto(nextImages[0])||active.some(v=>!verifiedPhoto(b.variants.find((x:{id:string})=>x.id===v.id)?.imageUrl??v.imageUrl)))bad("A verified brand or confirmed unbranded status, plus permitted photos of the product and active shades, are required.");
       if(d.merchantApproved){
         if(active.length){for(const v of active){const value=identifier(record(d.identifiers)?d.identifiers[v.id]:null);if(!value.gtin&&!value.mpn&&!value.noIdentifiers)bad("Enter a verified GTIN or MPN for every active shade, or confirm that neither exists.");ids[v.id]=value;}}
         else {base=identifier(d.base);if(!base.gtin&&!base.mpn&&!base.noIdentifiers)bad("Enter a verified GTIN or MPN, or confirm that neither exists.");}
       }
     }
     metadata.brand=String(d.brand).trim();metadata.unbranded=d.unbranded===true&&!String(d.brand).trim();metadata.discoveryApproved=d.approved===true;metadata.merchant={approved:d.merchantApproved===true,condition:"new",...base,variants:ids} as Prisma.JsonObject;
   }
   const result=await tx.product.updateMany({where:{id:p.id,updatedAt:expected},data:{name:nextName,price:price(b.price),compareAtPrice:b.compareAtPrice?price(b.compareAtPrice):null,description:description(b.description),metadata:metadata as Prisma.InputJsonValue,...(b.categoryId!==undefined?{categoryId:b.categoryId}:{}),isActive:b.isActive===true,isFeatured:b.isFeatured===true,images:nextImages,...(p.variants.length?{}:{inventory:stock(b.inventory)})}});
   if(result.count!==1)throw new CheckoutError("Product or stock changed. Reload before saving.",409);
   await tx.adminAudit.create({data:{actor:actor.id,action:"PRODUCT_UPDATE",target:p.id,detail:{discoveryApproval:metadata.discoveryApproved===true,oldStock:p.inventory,newStock:p.variants.length?p.inventory:stock(b.inventory),shades:p.variants.map(v=>({id:v.id,before:v.inventory,after:stock(b.variants.find((x:{id:string})=>x.id===v.id).inventory)}))}}});
   return tx.product.findUniqueOrThrow({where:{id:p.id},include:{variants:true,category:true}});
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 return NextResponse.json({product});
 }catch(e){return fail(e);}
}

/** Owner batch attestation of existing catalogue data only. No price, stock or image writes. */
export async function PATCH(req:NextRequest){
 const actor=await requireAdminSession(req);if(!actor)return NextResponse.json({error:"Unauthorized"},{status:401});
 if(actor.role!=="SUPER_ADMIN")return NextResponse.json({error:"Only the store owner can approve listings."},{status:403});
 try{
  const raw=await req.text();if(raw.length>200000)bad("Batch too large.");
  const b=JSON.parse(raw);if(b.action!=="merchantBatch"||b.confirm!==true||!Array.isArray(b.rows)||!b.rows.length||b.rows.length>100||new Set(b.rows.map((x:any)=>x.id)).size!==b.rows.length)bad("Select and confirm a valid batch.");
  const updated=await prisma.$transaction(async tx=>{
   let offers=0;
   for(const row of b.rows){
    if(typeof row.id!=="string"||typeof row.brand!=="string"||(!row.brand.trim()&&row.unbranded!==true)||(!!row.brand.trim()&&row.unbranded===true)||row.brand.length>100||/[<>]/.test(row.brand))bad("Enter the actual brand or confirm that the selected product truly has no brand.");
    const expected=version(row.expectedUpdatedAt);
    const p=await tx.product.findUnique({where:{id:row.id},include:{variants:true}});
    if(!p||!p.isActive||p.updatedAt.getTime()!==expected.getTime())throw new CheckoutError("A selected product changed. Reload the batch.",409);
    const active=p.variants.filter(v=>v.isActive);
    if(!verifiedPhoto(p.images[0])||active.some(v=>!verifiedPhoto(v.imageUrl))||p.variants.length&&!active.length)bad(p.name+": valid main and active shade photos required.");
    const ids:Record<string,{gtin:string;mpn:string;noIdentifiers:boolean}>={};let base={gtin:"",mpn:"",noIdentifiers:false};
    const check=(input:unknown)=>{const value=identifier(input);if(!value.gtin&&!value.mpn&&!value.noIdentifiers)bad(p.name+": enter a verified identifier or confirm genuine absence.");return value};
    if(active.length){for(const v of active)ids[v.id]=check(record(row.identifiers)?row.identifiers[v.id]:null);}
    else base=check(row.base);
    const metadata:Prisma.JsonObject=record(p.metadata)?{...p.metadata} as Prisma.JsonObject:{};
    metadata.brand=row.brand.trim();metadata.unbranded=row.unbranded===true&&!row.brand.trim();metadata.discoveryApproved=true;
    metadata.merchant={approved:true,condition:"new",...base,variants:ids};
    const result=await tx.product.updateMany({where:{id:p.id,updatedAt:expected},data:{metadata:metadata as Prisma.InputJsonValue}});
    if(result.count!==1)throw new CheckoutError("A selected product changed. Reload the batch.",409);
    await tx.adminAudit.create({data:{actor:actor.id,action:"MERCHANT_BATCH_APPROVAL",target:p.id,detail:{brand:row.brand.trim(),unbranded:metadata.unbranded,offers:active.length||1}}});
    offers+=active.length||1;
   }
   return {products:b.rows.length,offers};
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:30000});
  return NextResponse.json(updated,{headers:{"Cache-Control":"no-store"}});
 }catch(e){return fail(e);}
}
