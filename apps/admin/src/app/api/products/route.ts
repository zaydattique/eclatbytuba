import {NextRequest,NextResponse} from "next/server";
import {prisma,getProducts,getProductById,createProduct,CheckoutError,Prisma} from "@eclat/db";
import {requireAdminSession} from "@/lib/access";
const bad=(message:string)=>{throw new CheckoutError(message);};
function price(v:unknown){if((typeof v!=="string"&&typeof v!=="number")||String(v).trim()===""||!/^\d{1,8}(?:\.\d{1,2})?$/.test(String(v))||Number(v)<=0)throw new CheckoutError("Enter a valid PKR price.");return Number(v);}
function stock(v:unknown){if((typeof v!=="string"&&typeof v!=="number")||!/^\d{1,6}$/.test(String(v)))throw new CheckoutError("Enter verified stock as a nonnegative whole number.");return Number(v);}
function version(v:unknown){if(typeof v!=="string"||!Number.isFinite(Date.parse(v)))throw new CheckoutError("Reload the product before editing.",409);return new Date(v);}
function name(v:unknown){if(typeof v!=="string"||!v.trim()||v.length>200)throw new CheckoutError("Invalid product name.");return v.trim();}
function images(v:unknown):string[]{if(!Array.isArray(v)||v.length>30||v.some(x=>typeof x!=="string"||x.length>1000||(!x.startsWith("https://")&&!x.startsWith("/media/"))))throw new CheckoutError("Invalid image URLs.");return v;}
function seoText(v:unknown,max:number){if(typeof v!=="string"||v.length>max||/[<>]/.test(v)||/100\s*%\s*original/i.test(v))throw new CheckoutError("Check SEO text length and wording.");return v.trim();}
function description(v:unknown){if(typeof v!=="string"||v.length>10000)throw new CheckoutError("Invalid description.");return v;}
function fail(e:unknown){return e instanceof CheckoutError?NextResponse.json({error:e.message},{status:e.status}):e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2034"?NextResponse.json({error:"Stock or product changed. Reload before saving."},{status:409}):NextResponse.json({error:"Unable to save product."},{status:500});}
export async function GET(req:NextRequest){
 if(!await requireAdminSession(req))return NextResponse.json({error:"Unauthorized"},{status:401});
 try{const id=req.nextUrl.searchParams.get("id");if(id){const product=await getProductById(id);return product?NextResponse.json({product},{headers:{"Cache-Control":"no-store"}}):NextResponse.json({error:"Product not found"},{status:404});}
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
   const metadata=p.metadata&&typeof p.metadata==="object"&&!Array.isArray(p.metadata)?{...p.metadata}:{};if(b.seoTitle!==undefined)metadata.customSeoTitle=seoText(b.seoTitle,85);if(b.seoDescription!==undefined)metadata.customSeoDescription=seoText(b.seoDescription,160);
   const result=await tx.product.updateMany({where:{id:p.id,updatedAt:expected},data:{name:name(b.name),price:price(b.price),compareAtPrice:b.compareAtPrice?price(b.compareAtPrice):null,description:description(b.description),metadata:metadata as Prisma.InputJsonValue,...(b.categoryId!==undefined?{categoryId:b.categoryId}:{}),isActive:b.isActive===true,isFeatured:b.isFeatured===true,images:images(b.images),...(p.variants.length?{}:{inventory:stock(b.inventory)})}});
   if(result.count!==1)throw new CheckoutError("Product or stock changed. Reload before saving.",409);
   await tx.adminAudit.create({data:{actor:actor.id,action:"PRODUCT_UPDATE",target:p.id,detail:{oldStock:p.inventory,newStock:p.variants.length?p.inventory:stock(b.inventory),shades:p.variants.map(v=>({id:v.id,before:v.inventory,after:stock(b.variants.find((x:{id:string})=>x.id===v.id).inventory)}))}}});
   return tx.product.findUniqueOrThrow({where:{id:p.id},include:{variants:true,category:true}});
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 return NextResponse.json({product});
 }catch(e){return fail(e);}
}
