import {NextRequest,NextResponse} from "next/server";
import {isDeepStrictEqual} from "node:util";
import {randomUUID} from "node:crypto";
import {prisma,getProducts,getProductById,CheckoutError,Prisma,validateProductEditorial,existingSeoPath} from "@eclat/db";
import {merchantPhotoUrl,merchantIdentity,merchantBrand,merchantDistinctPhotos,merchantPack,merchantPackRequired} from "@eclat/config";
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
function identifier(v:unknown){if(!record(v))bad("Enter product identifiers.");const row=v as Record<string,unknown>;const gtin=typeof row.gtin==="string"?row.gtin.trim():"",mpn=typeof row.mpn==="string"?row.mpn.trim():"";if(gtin){if(!/^(?:\d{8}|\d{12,14})$/.test(gtin)||/^0+$/.test(gtin))bad("Invalid GTIN.");const digits=[...gtin].map(Number),check=digits.pop();if((10-digits.reverse().reduce((sum,d,i)=>sum+d*(i%2===0?3:1),0)%10)%10!==check)bad("GTIN checksum is invalid.");}if(mpn.length>70||/[<>]/.test(mpn))bad("Invalid MPN.");const noIdentifiers=row.noIdentifiers===true;if(noIdentifiers&&(gtin||mpn))bad("Choose either verified identifiers or confirmed absence, not both.");return {gtin,mpn,noIdentifiers}}
function productEditorial(input:unknown,images:string[],ids:string[]){
 try{return validateProductEditorial(input,images,ids)}catch(e){throw new CheckoutError(e instanceof Error?e.message:"Invalid editorial fields.")}
}
function fail(e:unknown){return e instanceof CheckoutError?NextResponse.json({error:e.message},{status:e.status}):e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2034"?NextResponse.json({error:"Stock or product changed. Reload before saving."},{status:409}):NextResponse.json({error:"Unable to save product."},{status:500});}
export async function GET(req:NextRequest){
 const actor=await requireAdminSession(req);if(!actor)return NextResponse.json({error:"Unauthorized"},{status:401});
 try{const id=req.nextUrl.searchParams.get("id");if(id){const product=await getProductById(id);const draft=product?await prisma.setting.findUnique({where:{key:"product-seo-draft:"+product.id}}):null;
 const history=product?await prisma.adminAudit.findMany({where:{target:product.id,action:{in:["PRODUCT_SEO_DRAFT","PRODUCT_SEO_PUBLISH"]}},orderBy:{createdAt:"desc"},take:10,select:{createdAt:true,detail:true}}):[];
 return product?NextResponse.json({product,editorialDraft:draft?.value??null,editorialHistory:history,canApproveDiscovery:actor.role==="SUPER_ADMIN"},{headers:{"Cache-Control":"no-store"}}):NextResponse.json({error:"Product not found"},{status:404});}
 return NextResponse.json({products:await getProducts({activeOnly:false})},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Unable to load products"},{status:503});}
}
export async function POST(req:NextRequest){
 const actor=await requireAdminSession(req);if(!actor)return NextResponse.json({error:"Unauthorized"},{status:401});
 try{const b=await req.json();if(typeof b.slug!=="string"||! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(b.slug)||b.slug.length>180)bad("Invalid slug.");
 const photos=images(b.images??[]);if(photos.some(x=>!merchantPhotoUrl(x)))bad("Select an approved catalogue media URL.");
 const product=await prisma.$transaction(async tx=>{const product=await tx.product.create({data:{name:name(b.name),slug:b.slug,description:description(b.description||""),price:price(b.price),compareAtPrice:b.compareAtPrice?price(b.compareAtPrice):null,inventory:stock(b.inventory??0),categoryId:typeof b.categoryId==="string"?b.categoryId:undefined,isActive:b.isActive===true,isFeatured:b.isFeatured===true,images:photos,tags:[]},include:{category:true,variants:true}});await tx.adminAudit.create({data:{actor:actor.id,action:"PRODUCT_CREATE",target:product.id,detail:{active:product.isActive}}});return product});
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
   const sparse=b.variantPatch===true;
   if(!Array.isArray(b.variants)||(!sparse&&b.variants.length!==p.variants.length)||b.variants.length>p.variants.length||b.variants.some((v:unknown)=>!record(v)||typeof v.id!=="string")||new Set(b.variants.map((v:{id:string})=>v.id)).size!==b.variants.length)bad("Reload the shade list.");
   const shadeChanges:{id:string;fields:string[];before:number;after:number}[]=[];
   for(const v of b.variants){
     const original=p.variants.find(x=>x.id===v.id);if(!original)throw new CheckoutError("Unknown shade.");
     const expectedShade=version(v.expectedUpdatedAt);
     const inventory=v.inventory===undefined&&sparse?original.inventory:stock(v.inventory);
     const shadePrice=v.price===undefined&&sparse?(original.price===null?null:Number(original.price)):v.price===""||v.price===null?null:price(v.price);
     const imageUrl=v.imageUrl===undefined?original.imageUrl:v.imageUrl?images([v.imageUrl])[0]:null;
     if(imageUrl&&imageUrl!==original.imageUrl&&!merchantPhotoUrl(imageUrl))bad("New shade photos must use approved catalogue media URLs.");
     const data={...(inventory!==original.inventory?{inventory}:{}),...(shadePrice!==(original.price===null?null:Number(original.price))?{price:shadePrice}:{}),...(imageUrl!==original.imageUrl?{imageUrl}:{})};
     if(!Object.keys(data).length)continue;
     if(expectedShade.getTime()!==original.updatedAt.getTime())throw new CheckoutError("Shade stock or media changed. Reload before saving.",409);
     const result=await tx.productVariant.updateMany({where:{id:v.id,productId:p.id,updatedAt:expectedShade},data});
     if(result.count!==1)throw new CheckoutError("Shade stock changed. Reload before saving.",409);
     shadeChanges.push({id:v.id,fields:Object.keys(data),before:original.inventory,after:inventory});
   }
   if(b.categoryId!==undefined&&b.categoryId!==null&&(typeof b.categoryId!=="string"||!await tx.category.findUnique({where:{id:b.categoryId}})))bad("Unknown collection.");
   const metadata:Prisma.JsonObject=p.metadata&&typeof p.metadata==="object"&&!Array.isArray(p.metadata)?{...p.metadata}:{};if(b.seoTitle!==undefined){const v=seoText(b.seoTitle,85);if(v!==String(metadata.customSeoTitle??""))metadata.customSeoTitle=v;}if(b.seoDescription!==undefined){const v=seoText(b.seoDescription,160);if(v!==String(metadata.customSeoDescription??""))metadata.customSeoDescription=v;}
   const nextImages=images(b.images),nextName=name(b.name),nextDescription=description(b.description);
   if(b.editorial!==undefined){
    if(Number.isInteger(b.draftRevision)&&b.draftRevision>0){
     const key="product-seo-draft:"+p.id,stored=await tx.setting.findUnique({where:{key}});
     if((stored?.value as any)?.revision!==b.draftRevision)throw new CheckoutError("Search draft changed. Reload before publishing.",409);
     await tx.setting.delete({where:{key}});
    }
    const editorial=productEditorial(b.editorial,nextImages,p.variants.map(v=>v.id));
    for(const link of editorial.links)if(!await existingSeoPath(link.path))bad("Linked page does not exist: "+link.path);
    if(!editorial.indexable&&record(metadata.merchant)&&metadata.merchant.approved===true)bad("Revoke Merchant approval before disabling indexing.");
    metadata.editorial=editorial as unknown as Prisma.JsonObject;
   }

   if(nextImages.some(x=>!p.images.includes(x)&&!merchantPhotoUrl(x)))bad("New photos must use approved catalogue media URLs.");
   if(nextDescription!==p.description){if(nextDescription.trim())metadata.customProductDescription=nextDescription;else delete metadata.customProductDescription;}
   const identityChanged=nextName!==p.name||nextDescription!==p.description||!isDeepStrictEqual(nextImages,p.images)||shadeChanges.some(v=>v.fields.includes("imageUrl"))||(b.categoryId!==undefined&&b.categoryId!==p.categoryId);
   if(identityChanged){metadata.discoveryApproved=false;if(record(metadata.merchant))metadata.merchant={...metadata.merchant,approved:false} as Prisma.JsonObject;}
   if(b.discovery!==undefined){
     if(actor.role!=="SUPER_ADMIN")throw new CheckoutError("Only the store owner can approve product identity.",403);
     const d=b.discovery;
     if(!record(d)||typeof d.approved!=="boolean"||typeof d.merchantApproved!=="boolean"||typeof d.brand!=="string"||d.brand.length>100||/[<>]/.test(d.brand))bad("Invalid discovery approval.");
     if(d.merchantApproved&&!d.approved)bad("Approve factual product identity first.");
     if(identityChanged&&d.approved)bad("Save product identity or image changes first, then reload and approve the evidence separately.");
     const active=p.variants.filter(v=>v.isActive);
     const ids:Record<string,{gtin:string;mpn:string;noIdentifiers:boolean}>={};
     let base={gtin:"",mpn:"",noIdentifiers:false};
     if(d.approved){
       if(p.variants.length&&!active.length)bad("No active shade to approve.");
       if((!String(d.brand).trim()&&d.unbranded!==true)||(!!String(d.brand).trim()&&d.unbranded===true)||!merchantDistinctPhotos(nextImages[0],active.map(v=>{const incoming=b.variants.find((x:{id:string})=>x.id===v.id);return incoming?.imageUrl!==undefined?incoming.imageUrl:v.imageUrl})))bad("A verified brand or confirmed unbranded status, plus distinct permitted photos of the product and every active shade, are required.");
       if(d.merchantApproved){
         if(merchantPackRequired({name:nextName,slug:p.slug,category:b.categoryId?await tx.category.findUnique({where:{id:b.categoryId},select:{slug:true}}):b.categoryId===null?null:p.categoryId?await tx.category.findUnique({where:{id:p.categoryId},select:{slug:true}}):null})&&!merchantPack(metadata.pack))bad("Complete verified pack contents in Bulk Merchant review first.");
         if(active.length){for(const v of active){const value=identifier(record(d.identifiers)?d.identifiers[v.id]:null);if(!merchantIdentity(value,String(d.brand).trim()))bad("Enter a verified GTIN or MPN for every active shade, or confirm that neither exists.");ids[v.id]=value;}}
         else {base=identifier(d.base);if(!merchantIdentity(base,String(d.brand).trim()))bad("Enter a verified GTIN or MPN, or confirm that neither exists.");}
       }
     }
     metadata.brand=String(d.brand).trim();metadata.unbranded=d.unbranded===true&&!String(d.brand).trim();metadata.discoveryApproved=d.approved===true;metadata.merchant={...(record(metadata.merchant)?metadata.merchant:{}),approved:d.merchantApproved===true,condition:"new",...(d.merchantApproved?{...base,variants:ids}:{})} as Prisma.JsonObject;
   }
   const nextPrice=price(b.price),nextCompare=b.compareAtPrice?price(b.compareAtPrice):null,nextStock=p.variants.length?p.inventory:stock(b.inventory);
   const parentData:Prisma.ProductUncheckedUpdateManyInput={
     ...(nextName!==p.name?{name:nextName}:{}),
     ...(nextPrice!==Number(p.price)?{price:nextPrice}:{}),
     ...(nextCompare!==(p.compareAtPrice===null?null:Number(p.compareAtPrice))?{compareAtPrice:nextCompare}:{}),
     ...(nextDescription!==p.description?{description:nextDescription}:{}),
     ...(!isDeepStrictEqual(metadata,record(p.metadata)?p.metadata:{})?{metadata:metadata as Prisma.InputJsonValue}:{}),
     ...(b.categoryId!==undefined&&b.categoryId!==p.categoryId?{categoryId:b.categoryId}:{}),
     ...((b.isActive===true)!==p.isActive?{isActive:b.isActive===true}:{}),
     ...((b.isFeatured===true)!==p.isFeatured?{isFeatured:b.isFeatured===true}:{}),
     ...(!isDeepStrictEqual(nextImages,p.images)?{images:nextImages}:{}),
     ...(nextStock!==p.inventory?{inventory:nextStock}:{})
   };
   const fields=Object.keys(parentData);
   if(fields.length){
     const result=await tx.product.updateMany({where:{id:p.id,updatedAt:expected},data:parentData});
     if(result.count!==1)throw new CheckoutError("Product or stock changed. Reload before saving.",409);
   }
   if(b.editorial!==undefined&&(fields.includes("metadata"))){
    await tx.adminAudit.create({data:{actor:actor.id,action:"PRODUCT_SEO_PUBLISH",target:p.id,detail:{snapshot:{title:String(metadata.customSeoTitle||""),description:String(metadata.customSeoDescription||""),editorial:metadata.editorial??null}}}});
   }
   if(fields.length||shadeChanges.length)await tx.adminAudit.create({data:{actor:actor.id,action:"PRODUCT_UPDATE",target:p.id,detail:{fields,discoveryApproval:metadata.discoveryApproved===true,...(b.editorial!==undefined?{previousEditorial:(record(p.metadata)?p.metadata.editorial:null)??null}:{}),...(nextStock!==p.inventory?{oldStock:p.inventory,newStock:nextStock}:{}),shades:shadeChanges}}});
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
  const b=JSON.parse(raw);if(b.action==="productEditorialDraft")return await saveProductEditorialDraft(b,actor.id);if(b.action==="publishProductEditorial")return await publishProductEditorial(b,actor.id);if(b.action==="merchantEvidence")return await merchantEvidence(b,actor.id);
  if(b.action!=="merchantBatch"||b.confirm!==true||!Array.isArray(b.rows)||!b.rows.length||b.rows.length>100||new Set(b.rows.map((x:any)=>x.id)).size!==b.rows.length)bad("Select and confirm a valid batch.");
  const updated=await prisma.$transaction(async tx=>{
   let offers=0;
   for(const row of b.rows){
    if(typeof row.id!=="string"||typeof row.brand!=="string"||(!row.brand.trim()&&row.unbranded!==true)||(!!row.brand.trim()&&row.unbranded===true)||row.brand.length>100||/[<>]/.test(row.brand))bad("Enter the actual brand or confirm that the selected product truly has no brand.");
    const expected=version(row.expectedUpdatedAt);
    const p=await tx.product.findUnique({where:{id:row.id},include:{variants:true}});
    if(!p||!p.isActive||p.updatedAt.getTime()!==expected.getTime())throw new CheckoutError("A selected product changed. Reload the batch.",409);
    const active=p.variants.filter(v=>v.isActive);
    const packMetadata=record(p.metadata)?p.metadata:{};
    if(merchantPackRequired({name:p.name,slug:p.slug,category:p.categoryId?await tx.category.findUnique({where:{id:p.categoryId},select:{slug:true}}):null})&&!merchantPack(packMetadata.pack))bad(p.name+": verified pack contents and classification required.");
    if(!merchantDistinctPhotos(p.images[0],active.map(v=>v.imageUrl))||p.variants.length&&!active.length)bad(p.name+": distinct valid main and active shade photos required.");
    const ids:Record<string,{gtin:string;mpn:string;noIdentifiers:boolean}>={};let base={gtin:"",mpn:"",noIdentifiers:false};
    const check=(input:unknown)=>{const value=identifier(input);if(!merchantIdentity(value,row.brand.trim()))bad(p.name+": enter a valid identifier (MPN requires brand) or confirm genuine absence.");return value};
    if(active.length){for(const v of active)ids[v.id]=check(record(row.identifiers)?row.identifiers[v.id]:null);}
    else base=check(row.base);
    const metadata:Prisma.JsonObject=record(p.metadata)?{...p.metadata} as Prisma.JsonObject:{};
    metadata.brand=row.brand.trim();metadata.unbranded=row.unbranded===true&&!row.brand.trim();metadata.discoveryApproved=true;
    metadata.merchant={...(record(metadata.merchant)?metadata.merchant:{}),approved:true,condition:"new",...base,variants:ids};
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


/** Import factual evidence only. Dry run and commit share validation; never approve here. */
async function merchantEvidence(b:any,actor:string){
 if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>200||typeof b.preview!=="boolean"||(!b.preview&&b.confirm!==true))bad("Select a valid evidence batch and confirm its preview.");
 const seen=new Set<string>();const groups=new Map<string,any[]>();
 for(const row of b.rows){
  if(!record(row)||typeof row.productId!=="string"||typeof row.offerId!=="string")bad("Product and offer IDs required.");
  if(seen.has(row.offerId as string))bad("Duplicate offer ID: "+row.offerId);seen.add(row.offerId as string);
  const id=row.productId as string;groups.set(id,[...(groups.get(id)||[]),row]);
 }
 const result=await prisma.$transaction(async tx=>{
  const changes:{productId:string;offerId:string;field:string;before:string;after:string}[]=[];
  for(const [id,rows] of groups){
   const p=await tx.product.findUnique({where:{id},include:{variants:true}});
   if(!p||!p.isActive)throw new CheckoutError("Unknown or inactive product: "+id,409);
   const metadata:Prisma.JsonObject=record(p.metadata)?{...p.metadata} as Prisma.JsonObject:{};
   const merchant:Prisma.JsonObject=record(metadata.merchant)?{...metadata.merchant} as Prisma.JsonObject:{};
   const identities:Prisma.JsonObject=record(merchant.variants)?{...merchant.variants} as Prisma.JsonObject:{};
   const evidence:Prisma.JsonObject=record(merchant.evidence)?{...merchant.evidence} as Prisma.JsonObject:{};
   let nextImages=[...p.images],nextDescription=p.description,changed=false;
   const variantWrites:{id:string;version:Date;imageUrl:string}[]=[];
   const diff=(offerId:string,field:string,before:unknown,after:unknown)=>{
    const old=String(before??""),next=String(after??"");if(old===next)return false;
    changes.push({productId:id,offerId,field,before:old,after:next});changed=true;return true;
   };
   const input=(v:unknown,max:number)=>{if(v===undefined||v==="")return "";if(typeof v!=="string"||v.length>max||/[<>]/.test(v))bad("Invalid evidence field for "+p.name);return (v as string).trim()};
   const brands=new Set(rows.map(row=>input(row.brand,100)).filter(Boolean));
   if(brands.size>1)bad(p.name+": conflicting brands in one batch.");
   const brandInput=[...brands][0];const unbranded=rows.some(row=>row.unbranded===true);
   if(brandInput&&unbranded)bad(p.name+": conflicting brand and unbranded decisions.");
   if(brandInput||unbranded){
    const nextBrand=brandInput||"";const nextUnbranded=unbranded;
    if(diff(id,"brand",metadata.brand,nextBrand))metadata.brand=nextBrand;
    if(diff(id,"unbranded",metadata.unbranded===true,nextUnbranded))metadata.unbranded=nextUnbranded;
   }
   for(const row of rows){
    if(version(row.expectedUpdatedAt).getTime()!==p.updatedAt.getTime())throw new CheckoutError(p.name+": stale product version.",409);
    const parent=row.offerId===id;
    const variant=parent?null:p.variants.find(v=>v.id===row.offerId&&v.isActive);
    if(!parent&&!variant)bad(p.name+": unknown active offer "+row.offerId);
    if(variant&&version(row.expectedVariantUpdatedAt).getTime()!==variant.updatedAt.getTime())throw new CheckoutError(p.name+": stale shade version.",409);
    if(typeof row.sku!=="string"||row.sku!==(parent?p.sku||"":variant?.sku||""))bad(p.name+": SKU does not match offer "+row.offerId);
    const photo=input(row.photo,1000),note=input(row.evidence,1000),copy=input(row.description,2000);
    const condition=input(row.condition,20);
    if(row.pack!==undefined&&row.pack!==""){
     if(!parent)bad(p.name+": pack contents belong to the parent row.");
     let rawPack:unknown;try{rawPack=typeof row.pack==="string"?JSON.parse(row.pack):row.pack}catch{bad(p.name+": invalid pack manifest JSON.");}
     const pack=merchantPack(rawPack);if(!pack)throw new CheckoutError(p.name+": invalid pack contents or classification.");
     if(diff(id,"pack manifest",JSON.stringify(merchantPack(metadata.pack)),JSON.stringify(pack)))metadata.pack={kind:pack.kind,shadeMode:pack.shadeMode,items:pack.items.map(item=>({name:item.name,quantity:item.quantity,size:item.size,shade:item.shade,main:item.main}))};
    }
    if(condition&&condition!=="new")bad(p.name+": only verified new condition is supported.");
    if(photo){
     if(!merchantPhotoUrl(photo))bad(p.name+": rejected photo URL for "+row.offerId);
     if(parent){if(diff(id,"primary photo",nextImages[0],photo))nextImages=[photo,...nextImages.filter((v,i)=>i!==0&&v!==photo)];}
     else if(variant&&diff(variant.id,"shade photo",variant.imageUrl,photo))variantWrites.push({id:variant.id,version:variant.updatedAt,imageUrl:photo});
    }
    if(copy){if(!parent||/100\s*%\s*original|guaranteed authentic|verified authentic/i.test(copy))bad(p.name+": supply factual parent description without authenticity claims.");
     if(diff(id,"description",metadata.customProductDescription??nextDescription,copy)){metadata.customProductDescription=copy;nextDescription=copy;}}
    const hasIdentity=!!(row.gtin||row.mpn||row.noIdentifiers===true);
    if(hasIdentity){
     if(parent&&p.variants.length)bad(p.name+": enter identifiers on individual shades, not the parent.");
     const v=identifier(row);if(!merchantIdentity(v,merchantBrand(metadata)??""))bad(p.name+": invalid identifier for "+row.offerId);
     const previous=parent?merchant:record(identities[row.offerId])?identities[row.offerId] as Prisma.JsonObject:{};
     let idChanged=false;for(const key of ["gtin","mpn","noIdentifiers"] as const)idChanged=diff(row.offerId,key,previous[key],v[key])||idChanged;
     if(idChanged){if(parent)Object.assign(merchant,v);else identities[row.offerId]=v;}
    }
    if(note&&diff(row.offerId,"evidence",evidence[row.offerId],note))evidence[row.offerId]=note;
    if(condition&&diff(id,"condition",merchant.condition,condition))merchant.condition=condition;
   }
   if(!changed)continue;
   if(b.preview)continue;
   // A change is never an attestation: revoke approval and require owner review.
   metadata.discoveryApproved=false;merchant.approved=false;merchant.variants=identities;merchant.evidence=evidence;metadata.merchant=merchant;
   for(const v of variantWrites){
    const write=await tx.productVariant.updateMany({where:{id:v.id,productId:p.id,updatedAt:v.version},data:{imageUrl:v.imageUrl}});
    if(write.count!==1)throw new CheckoutError(p.name+": shade changed.",409);
   }
   const write=await tx.product.updateMany({where:{id:p.id,updatedAt:p.updatedAt},data:{images:nextImages,description:nextDescription,metadata:metadata as Prisma.InputJsonValue}});
   if(write.count!==1)throw new CheckoutError(p.name+": product changed.",409);
   await tx.adminAudit.create({data:{actor,action:"MERCHANT_EVIDENCE_IMPORT",target:p.id,detail:{fields:changes.filter(c=>c.productId===id).map(c=>({offerId:c.offerId,field:c.field})),approvalRevoked:true}}});
  }
  return {preview:b.preview,changes,products:new Set(changes.map(c=>c.productId)).size};
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:30000});
 return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
}

/** Draft search content independently of catalogue, stock and checkout changes. */
async function saveProductEditorialDraft(b:any,actor:string){
 if(typeof b.id!=="string"||!Number.isInteger(b.revision)||b.revision<0)bad("Invalid draft revision.");
 const title=seoText(b.title,85),descriptionText=seoText(b.description,160);
 return prisma.$transaction(async tx=>{
  const product=await tx.product.findUnique({where:{id:b.id},include:{variants:true}});
  if(!product)throw new CheckoutError("Product not found.",404);
  const editorial=productEditorial(b.editorial,product.images,product.variants.map(v=>v.id));
  for(const link of editorial.links)if(!await existingSeoPath(link.path))bad("Linked page does not exist.");
  const key="product-seo-draft:"+product.id,row=await tx.setting.findUnique({where:{key}});
  const prior=row?.value as any;
  if((prior?.revision??0)!==b.revision||(prior?.token??"")!==(b.token??""))throw new CheckoutError("Draft changed. Reload before saving.",409);
  const value={title,description:descriptionText,editorial,revision:b.revision+1,token:randomUUID(),baseUpdatedAt:product.updatedAt.toISOString()};
  await tx.setting.upsert({where:{key},create:{key,value:value as unknown as Prisma.InputJsonValue},update:{value:value as unknown as Prisma.InputJsonValue}});
  await tx.adminAudit.create({data:{actor,action:"PRODUCT_SEO_DRAFT",target:product.id,detail:{revision:value.revision,snapshot:value as unknown as Prisma.InputJsonValue}}});
  return NextResponse.json({draft:value});
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}

/** Publish only the saved search fields. Never write price, inventory or offer identity. */
async function publishProductEditorial(b:any,actor:string){
 if(typeof b.id!=="string"||typeof b.token!=="string"||!b.token)bad("Save a search draft first.");
 return prisma.$transaction(async tx=>{
  const key="product-seo-draft:"+b.id;
  const [row,product]=await Promise.all([
   tx.setting.findUnique({where:{key}}),
   tx.product.findUnique({where:{id:b.id},include:{variants:true}})
  ]);
  const draft=row?.value as any;
  if(!product||!draft||draft.token!==b.token)throw new CheckoutError("Search draft changed. Reload before publishing.",409);
  if(draft.baseUpdatedAt!==product.updatedAt.toISOString())throw new CheckoutError("Product changed. Reload and save the search draft again.",409);
  const title=seoText(draft.title,85),description=seoText(draft.description,160);
  const editorial=productEditorial(draft.editorial,product.images,product.variants.map(v=>v.id));
  for(const link of editorial.links)if(!await existingSeoPath(link.path))bad("Linked page does not exist: "+link.path);
  const metadata:Prisma.JsonObject=record(product.metadata)?{...product.metadata} as Prisma.JsonObject:{};
  if(!editorial.indexable&&record(metadata.merchant)&&metadata.merchant.approved===true)bad("Revoke Merchant approval before disabling indexing.");
  metadata.customSeoTitle=title;metadata.customSeoDescription=description;
  metadata.editorial=editorial as unknown as Prisma.JsonObject;
  const result=await tx.product.updateMany({where:{id:product.id,updatedAt:product.updatedAt},data:{metadata:metadata as Prisma.InputJsonValue}});
  if(result.count!==1)throw new CheckoutError("Product changed. Reload before publishing.",409);
  await tx.setting.delete({where:{key}});
  await tx.adminAudit.create({data:{actor,action:"PRODUCT_SEO_PUBLISH",target:product.id,detail:{snapshot:{title,description,editorial} as unknown as Prisma.InputJsonValue}}});
  const saved=await tx.product.findUniqueOrThrow({where:{id:product.id},select:{updatedAt:true}});
  return NextResponse.json({updatedAt:saved.updatedAt},{headers:{"Cache-Control":"no-store"}});
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}
