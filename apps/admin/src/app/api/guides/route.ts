import {NextRequest,NextResponse} from "next/server";
import {prisma,Prisma,validateGuide,guideSlug} from "@eclat/db";
import {stat} from "node:fs/promises";
import path from "node:path";
import {requireAdminSession} from "@/lib/access";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req:NextRequest){
 const actor=await requireAdminSession(req);if(actor?.role!=="SUPER_ADMIN")return reply({error:"Unauthorized"},401);
 const [guides,products,categories]=await Promise.all([prisma.guide.findMany({orderBy:{slug:"asc"}}),prisma.product.findMany({select:{slug:true,name:true},orderBy:{name:"asc"}}),prisma.category.findMany({select:{slug:true,name:true},orderBy:{name:"asc"}})]);
 return reply({guides,products,categories});
}
export async function POST(req:NextRequest){
 const actor=await requireAdminSession(req);if(actor?.role!=="SUPER_ADMIN")return reply({error:"Unauthorized"},401);
 try{
 const body=await req.json();
 const {slug,action,version}=body;
 if(!guideSlug(slug)||!["create","save","publish","unpublish","archive","restore"].includes(action))return reply({error:"Invalid guide action"},400);
 const editable=["create","save","publish"].includes(action);
 const content=editable?validateGuide(body.content):null;
 if(content&&content.slug!==slug)return reply({error:"Guide URL cannot change"},400);
 if(content?.image&&action==="publish"){
   const root=process.env.ECLAT_MEDIA_DIR;
   if(!root||!path.isAbsolute(root)||!(await stat(path.join(root,content.image.slice("/media/".length))).catch(()=>null))?.isFile())return reply({error:"Select an existing image from the media library"},400);
 }
 return await prisma.$transaction(async tx=>{
  if(content){
    const slugs=[...new Set([...content.products,...(content.exclude??[])])];
    if(await tx.product.count({where:{slug:{in:slugs}}})!==slugs.length)return reply({error:"Select existing catalogue products"},400);
    if(content.category&&!await tx.category.findUnique({where:{slug:content.category}}))return reply({error:"Select an existing collection"},400);
  }
  if(action==="create"){
    const row=await tx.guide.create({data:{slug,draft:content as unknown as Prisma.InputJsonValue}});
    await tx.adminAudit.create({data:{actor:actor.id,action:"GUIDE_CREATE",target:slug,detail:{version:row.version}}});
    return reply(row,201);
  }
  if(!Number.isInteger(version)||version<1)return reply({error:"Reload the guide before editing"},409);
  const before=await tx.guide.findUnique({where:{slug}});
  if(!before)return reply({error:"Guide not found"},404);
  if(before.archived&&action!=="restore")return reply({error:"Restore archived guide first"},409);
  const draft=content as unknown as Prisma.InputJsonValue;
  const data:Prisma.GuideUpdateManyMutationInput={version:{increment:1},...(content?{draft}:{}),...(action==="publish"?{published:draft,publishedAt:new Date()}:{}),...(action==="unpublish"||action==="archive"?{published:Prisma.DbNull,publishedAt:null}:{}),...(action==="archive"?{archived:true}:action==="restore"?{archived:false}:{})};
  if((await tx.guide.updateMany({where:{slug,version},data})).count!==1)return reply({error:"Guide changed. Reload and retry."},409);
  const row=await tx.guide.findUniqueOrThrow({where:{slug}});
  await tx.adminAudit.create({data:{actor:actor.id,action:"GUIDE_"+action.toUpperCase(),target:slug,detail:{version:row.version}}});
  return reply(row);
 });
 }catch(e){return reply({error:e instanceof Prisma.PrismaClientKnownRequestError?"Guide conflict or database error":e instanceof Error&&/^Invalid guide/.test(e.message)?e.message:"Guide save failed"},e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2002"?409:400)}
}
