import {NextRequest,NextResponse} from "next/server";
import {prisma,Prisma,getSeoPage,getPlannerConfig,savePlannerConfig,seoPagePath,saveSeoPage,seoRedirectVersion,saveSeoRedirects} from "@eclat/db";
import {merchantIdentity,merchantBrand,merchantPhotoUrl,merchantDistinctPhotos,merchantPack,merchantPackRequired} from "@eclat/config";
import {requireAdminSession} from "@/lib/access";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req:NextRequest){
 const actor=await requireAdminSession(req);if(actor?.role!=="SUPER_ADMIN")return reply({error:"Owner access required."},403);
 try{
  if(req.nextUrl.searchParams.get("planner")==="1")return reply({config:await getPlannerConfig(),categories:await prisma.category.findMany({where:{isActive:true},select:{slug:true,name:true}})});
  const path=req.nextUrl.searchParams.get("path");
  if(path){
   if(!seoPagePath(path))return reply({error:"Invalid page."},400);
   const [page,history]=await Promise.all([getSeoPage(path),prisma.adminAudit.findMany({where:{target:path,action:{startsWith:"SEO_PAGE_"}},orderBy:{createdAt:"desc"},take:20,select:{createdAt:true,action:true,detail:true}})]);
   return reply({page,history});
  }
  if(req.nextUrl.searchParams.get("redirects")==="1")return reply(await seoRedirectVersion());
  const [categories,guides,products]=await Promise.all([
   prisma.category.findMany({where:{isActive:true},select:{slug:true,name:true}}),
   prisma.guide.findMany({where:{archived:false,published:{not:Prisma.DbNull}},select:{slug:true}}),
   prisma.product.findMany({where:{isActive:true},include:{variants:true,category:true},orderBy:{name:"asc"}})
  ]);
  const pages=[...["/basket-planner","/","/products","/collections","/guides","/delivery","/about","/shipping","/returns","/privacy","/terms","/contact","/delivery/lahore","/delivery/karachi","/delivery/islamabad","/delivery/rawalpindi","/delivery/faisalabad","/delivery/multan"],
   ...categories.map(c=>"/collections/"+c.slug),...guides.map(g=>"/guides/"+g.slug)];
  const titles=new Map<string,number>();
  for(const p of products){const m=p.metadata as any;const title=String(m?.customSeoTitle||"").trim().toLowerCase();if(title)titles.set(title,(titles.get(title)||0)+1)}
  const checks=products.map(p=>{
   const m=p.metadata as any,merchant=m?.merchant,variants=p.variants.filter(v=>v.isActive),brand=merchantBrand(m);
   const identity=variants.length?variants.map(v=>merchant?.variants?.[v.id]):[merchant];
   const flags:string[]=[];
   if(!p.images[0]||!merchantPhotoUrl(p.images[0]))flags.push("Main photo needs review");
   if(!merchantDistinctPhotos(p.images[0],variants.map(v=>v.imageUrl)))flags.push("Distinct shade photos needed");
   if(!brand&&m?.unbranded!==true)flags.push("Brand status unverified");
   if(identity.some(i=>!merchantIdentity(i,brand||"")))flags.push("Identifier evidence missing");
   if(merchantPackRequired(p)&&!merchantPack(m?.pack))flags.push("Pack contents needed");
   if(m?.discoveryApproved!==true||merchant?.approved!==true)flags.push("Owner approval pending");
   if(m?.editorial?.indexable===false)flags.push("Search indexing disabled");
   if(m?.customSeoTitle&&titles.get(String(m.customSeoTitle).trim().toLowerCase())!>1)flags.push("Duplicate custom title");
   if(!m?.customSeoDescription)flags.push("Custom description missing");
   return {id:p.id,name:p.name,slug:p.slug,flags};
  });
  return reply({pages,products:checks});
 }catch{return reply({error:"Unable to load SEO checks."},503)}
}
export async function POST(req:NextRequest){
 const actor=await requireAdminSession(req);if(actor?.role!=="SUPER_ADMIN")return reply({error:"Owner access required."},403);
 try{
  const raw=await req.text();if(raw.length>500000)return reply({error:"Request too large."},400);
  const b=JSON.parse(raw);
  if(b.action==="planner")return reply(await savePlannerConfig(b.config,actor.id));
  if(b.action==="redirects")return reply(await saveSeoRedirects(b.rows,b.version,actor.id));
  if(typeof b.path!=="string")return reply({error:"Invalid page."},400);
  return reply(await saveSeoPage(b.path,b.content,b.revision,b.action,actor.id));
 }catch(e){
  const conflict=e instanceof Error&&/changed|reload/i.test(e.message)||e instanceof Prisma.PrismaClientKnownRequestError&&["P2034","P2002"].includes(e.code);
  return reply({error:conflict?"Content changed. Reload before saving.":e instanceof Error&&!(e instanceof Prisma.PrismaClientKnownRequestError)?e.message:"Save failed."},conflict?409:400);
 }
}
