import {prisma,Prisma} from "./index";

export type SeoPageContent={
 title:string; description:string; heading:string; intro:string;
 sections:{heading:string;body:string}[]; faqs:{question:string;answer:string}[];
 links:{path:string;label:string}[]; indexable:boolean;
};
export type SeoPageRecord={draft:SeoPageContent;published:SeoPageContent|null;revision:number;publishedAt:string|null};
const prefix="seo-page-v1:";
const fixed=new Set(["/basket-planner","/","/collections","/guides","/delivery","/about","/shipping","/returns","/privacy","/terms","/contact","/products"]);
const cities=new Set(["lahore","karachi","islamabad","rawalpindi","faisalabad","multan"]);
export function seoPagePath(v:unknown):v is string{
 return typeof v==="string"&&(fixed.has(v)||/^\/(collections|guides)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)&&v.length<180||/^\/delivery\/[a-z0-9-]+$/.test(v)&&cities.has(v.split("/")[2]));
}
function text(v:unknown,max:number,required=false):string{
 if(typeof v!=="string"||v.length>max||/[<>]/.test(v)||required&&!v.trim())throw Error("Check editorial text and length.");
 return v.trim();
}
export function validateSeoPage(input:unknown):SeoPageContent{
 if(!input||typeof input!=="object")throw Error("Invalid page.");
 const b=input as Record<string,unknown>;
 const list=(v:unknown,max:number)=>{if(!Array.isArray(v)||v.length>max||v.some(x=>!x||typeof x!=="object"))throw Error("Invalid sections or links.");return v as Record<string,unknown>[]};
 const links=list(b.links,20).map(x=>({path:text(x.path,200,true),label:text(x.label,120,true)}));
 if(links.some(x=>!seoPagePath(x.path)&&!/^\/products\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x.path)))throw Error("Use an internal catalogue or editorial path.");
 if(typeof b.indexable!=="boolean")throw Error("Choose indexing status.");
 return {title:text(b.title,85,true),description:text(b.description,160,true),heading:text(b.heading,200,true),intro:text(b.intro,3000),indexable:b.indexable,
 sections:list(b.sections,20).map(x=>({heading:text(x.heading,200,true),body:text(x.body,8000,true)})),
 faqs:list(b.faqs,20).map(x=>({question:text(x.question,250,true),answer:text(x.answer,3000,true)})),links};
}
export async function existingSeoPath(path:string,db:Pick<typeof prisma,"category"|"guide"|"product">=prisma){
 if(!seoPagePath(path)&&!/^\/products\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path))return false;
 const [,family,slug]=path.split("/");
 if(!slug)return fixed.has(path);
 if(family==="collections")return !!await db.category.findFirst({where:{slug,isActive:true},select:{id:true}});
 if(family==="guides")return !!await db.guide.findFirst({where:{slug,archived:false,published:{not:Prisma.DbNull}},select:{slug:true}});
 if(family==="products")return !!await db.product.findFirst({where:{slug,isActive:true},select:{id:true}});
 return family==="delivery"&&cities.has(slug);
}
export async function publishedSeoPages(){
 const rows=await prisma.setting.findMany({where:{key:{startsWith:prefix}}});
 const result=new Map<string,SeoPageRecord>();
 for(const row of rows){const path=row.key.slice(prefix.length);if(seoPagePath(path))result.set(path,row.value as unknown as SeoPageRecord)}
 return result;
}
export async function getSeoPage(path:string):Promise<SeoPageRecord|null>{
 if(!seoPagePath(path))return null;
 const row=await prisma.setting.findUnique({where:{key:prefix+path}});
 return row?row.value as unknown as SeoPageRecord:null;
}
export async function saveSeoPage(path:string,input:unknown,revision:unknown,action:unknown,actor:string){
 if(!seoPagePath(path)||!await existingSeoPath(path)||!["save","publish","restore"].includes(String(action)))throw Error("Unknown page or action.");
 const content=validateSeoPage(input);
 if(!content.indexable&&fixed.has(path))throw Error("Core pages must remain indexable.");
 for(const link of content.links)if(!await existingSeoPath(link.path))throw Error("A linked page does not exist: "+link.path);
 return prisma.$transaction(async tx=>{
  const key=prefix+path,row=await tx.setting.findUnique({where:{key}});
  const old=row?row.value as unknown as SeoPageRecord:null;
  if((old?.revision??0)!==revision)throw Error("Page changed. Reload before saving.");
  const previous=await tx.setting.findUnique({where:{key:"seo-previous-v1:"+path}});
  if(action==="restore"&&!previous)throw Error("No previous publication.");
  const restored=action==="restore"?validateSeoPage(previous!.value):null;
  const publish=action==="publish"||action==="restore";
  const next:SeoPageRecord={draft:restored??content,published:publish?(restored??content):old?.published??null,revision:(old?.revision??0)+1,publishedAt:publish?new Date().toISOString():old?.publishedAt??null};
  if(publish&&old?.published)await tx.setting.upsert({where:{key:"seo-previous-v1:"+path},create:{key:"seo-previous-v1:"+path,value:old.published},update:{value:old.published}});
  const value=next as unknown as Prisma.InputJsonValue;
  await tx.setting.upsert({where:{key},create:{key,value},update:{value}});
  await tx.adminAudit.create({data:{actor,action:"SEO_PAGE_"+String(action).toUpperCase(),target:path,detail:{revision:next.revision,snapshot:next as unknown as Prisma.InputJsonValue}}});
  return next;
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}

const redirectKey="seo-redirects-v1";
export type SeoRedirect={from:string;to:string};
export function legacyPath(v:unknown):v is string{
 return typeof v==="string"&&/^\/(?:pages|products|collections|guides)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)&&v.length<180;
}
const reserved=new Set(["/collections/all","/collections/eye-makeup","/pages/eyes","/collections/lips","/pages/lips","/pages/face"]);
export async function getSeoRedirects():Promise<SeoRedirect[]>{
 const row=await prisma.setting.findUnique({where:{key:redirectKey}});
 return row&&Array.isArray(row.value)?row.value as unknown as SeoRedirect[]:[];
}
export async function saveSeoRedirects(input:unknown,expected:unknown,actor:string){
 if(!Array.isArray(input)||input.length>200)throw Error("Invalid redirects.");
 const rows:SeoRedirect[]=input.map(x=>({from:text(x?.from,180,true),to:text(x?.to,180,true)}));
 if(new Set(rows.map(r=>r.from)).size!==rows.length)throw Error("Duplicate source.");
 for(const r of rows){
  if(!legacyPath(r.from)||reserved.has(r.from)||r.from===r.to||rows.some(x=>x.from===r.to)||await existingSeoPath(r.from)||!await existingSeoPath(r.to))throw Error("Redirect must connect an unused legacy URL to a published canonical page.");
  const targetPage=await getSeoPage(r.to);
  if(targetPage?.published?.indexable===false)throw Error("Redirect target must be indexable.");
  if(r.to.startsWith("/products/")){
   const product=await prisma.product.findUnique({where:{slug:r.to.split("/")[2]},select:{metadata:true}});
   if((product?.metadata as any)?.editorial?.indexable===false)throw Error("Redirect target must be indexable.");
  }
  // Preserve inactive catalogue identities too.
  const [,family,slug]=r.from.split("/");
  if(family==="products"&&await prisma.product.findUnique({where:{slug}})||family==="collections"&&await prisma.category.findUnique({where:{slug}})||family==="guides"&&await prisma.guide.findUnique({where:{slug}}))throw Error("Source already has a catalogue identity.");
 }
 return prisma.$transaction(async tx=>{
  const row=await tx.setting.findUnique({where:{key:redirectKey}});
  if((row?.updatedAt.toISOString()??"initial")!==expected)throw Error("Redirects changed. Reload.");
  const saved=await tx.setting.upsert({where:{key:redirectKey},create:{key:redirectKey,value:rows as unknown as Prisma.InputJsonValue},update:{value:rows as unknown as Prisma.InputJsonValue}});
  await tx.adminAudit.create({data:{actor,action:"SEO_REDIRECTS",target:redirectKey,detail:{count:rows.length}}});
  return {rows,version:saved.updatedAt.toISOString()};
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}
export async function resolveSeoRedirect(path:string){
 if(!legacyPath(path)||reserved.has(path))return null;
 const row=(await getSeoRedirects()).find(r=>r.from===path);
 return row&&await existingSeoPath(row.to)?row.to:null;
}
export async function seoRedirectVersion(){
 const row=await prisma.setting.findUnique({where:{key:redirectKey}});
 return {rows:row&&Array.isArray(row.value)?row.value:[],version:row?.updatedAt.toISOString()??"initial"};
}

export type ProductEditorial={
 heading:string;indexable:boolean;sections:{heading:string;body:string}[];
 faqs:{question:string;answer:string}[];links:{path:string;label:string}[];
 media:{url:string;alt:string;caption:string;source:string}[];
 shadeFacts?:{id:string;finish:string;notes:string}[];
};
export const emptyProductEditorial:ProductEditorial={heading:"",indexable:true,sections:[],faqs:[],links:[],media:[]};
export function validateProductEditorial(input:unknown,images:string[],variantIds:string[]=[]):ProductEditorial{
 if(!input||typeof input!=="object")throw Error("Invalid product editorial fields.");
 const b=input as Record<string,unknown>;
 const list=(v:unknown,max:number)=>{if(!Array.isArray(v)||v.length>max||v.some(x=>!x||typeof x!=="object"))throw Error("Invalid editorial list.");return v as Record<string,unknown>[]};
 if(typeof b.indexable!=="boolean")throw Error("Choose indexing status.");
 const links=list(b.links,20).map(x=>({path:text(x.path,200,true),label:text(x.label,120,true)}));
 if(links.some(x=>!seoPagePath(x.path)&&!/^\/products\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x.path)))throw Error("Use a catalogue or editorial path.");
 const media=list(b.media,30).map(x=>({url:text(x.url,1000,true),alt:text(x.alt,250),caption:text(x.caption,500),source:text(x.source,500)}));
 if(media.some(x=>!images.includes(x.url))||new Set(media.map(x=>x.url)).size!==media.length)throw Error("Media must match existing product images.");
 const shadeFacts=b.shadeFacts===undefined?[]:list(b.shadeFacts,100).map(x=>({id:text(x.id,180,true),finish:text(x.finish,120),notes:text(x.notes,1000)}));
 if(shadeFacts.some(x=>!variantIds.includes(x.id))||new Set(shadeFacts.map(x=>x.id)).size!==shadeFacts.length)throw Error("Choose existing shades.");
 return {heading:text(b.heading,200),indexable:b.indexable,shadeFacts,
  sections:list(b.sections,20).map(x=>({heading:text(x.heading,200,true),body:text(x.body,8000,true)})),
  faqs:list(b.faqs,20).map(x=>({question:text(x.question,250,true),answer:text(x.answer,3000,true)})),links,media};
}

export type PlannerConfig={occasions:Record<string,string[]>;sources?:{label:string;url:string}[]};
export const defaultPlannerConfig:PlannerConfig={occasions:{
 daily:["lip-gloss","face","eyes"],work:["face","lipstick","eyes"],
 wedding:["face","eyes","lipstick","cosmetic-kits"],gift:["cosmetic-kits","lip-sets","lip-gloss"]
}};
export async function getPlannerConfig():Promise<PlannerConfig>{
 const row=await prisma.setting.findUnique({where:{key:"basket-planner-config-v1"}});
 return row?row.value as unknown as PlannerConfig:defaultPlannerConfig;
}
export async function savePlannerConfig(input:unknown,actor:string){
 if(!input||typeof input!=="object")throw Error("Invalid mappings.");
 const o=(input as PlannerConfig).occasions;
 const keys=["daily","work","wedding","gift"];
 const cats=await prisma.category.findMany({where:{isActive:true},select:{slug:true}});
 const valid=new Set(cats.map(c=>c.slug));
 const occasions:Record<string,string[]>={};
 for(const key of keys){
  const list=o?.[key];
  if(!Array.isArray(list)||list.length>20||list.some(x=>typeof x!=="string"||!valid.has(x)))throw Error("Select existing categories.");
  occasions[key]=[...new Set(list)];
 }
 const sources=(input as PlannerConfig).sources??[];
 if(!Array.isArray(sources)||sources.length>20)throw Error("Invalid sources.");
 const verifiedSources=sources.map(s=>{
  if(typeof s.label!=="string"||!s.label.trim()||s.label.length>150||typeof s.url!=="string"||s.url.length>1000)throw Error("Invalid source.");
  const url=new URL(s.url);if(url.protocol!=="https:"||url.username||url.password)throw Error("Use a public HTTPS source.");
  return {label:s.label.trim(),url:url.href};
 });
 return prisma.$transaction(async tx=>{
  const value={occasions,sources:verifiedSources};
  await tx.setting.upsert({where:{key:"basket-planner-config-v1"},create:{key:"basket-planner-config-v1",value},update:{value}});
  await tx.adminAudit.create({data:{actor,action:"PLANNER_MAPPINGS",target:"basket-planner-config-v1",detail:value}});
  return value;
 });
}
