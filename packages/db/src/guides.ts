import {prisma,Prisma} from "./index";
import {isGuideAuthorKey,type GuideAuthorKey} from "@eclat/config";
export type GuideContent={slug:string;title:string;heading?:string;desc:string;intro?:string;kind:string;products:string[];category?:string;max?:number;exclude?:string[];sections:string[][];links:string[][];shades?:string[][];image?:string;author?:GuideAuthorKey};
export const guideSlug=(s:unknown):s is string=>typeof s==="string"&&s.length<=150&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const txt=(s:unknown,n:number):s is string=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
const tuples=(x:unknown,n:number,max:number)=>Array.isArray(x)&&x.length<=max&&x.every(t=>Array.isArray(t)&&t.length===n&&t.every(s=>txt(s,5000)));
const slugs=(x:unknown)=>Array.isArray(x)&&x.length<=68&&x.every(guideSlug)&&new Set(x).size===x.length;
export function validateGuide(x:unknown):GuideContent{
 if(!x||typeof x!=="object"||Array.isArray(x))throw Error("Invalid guide");
 const g=x as GuideContent;
 if((g.author!==undefined&&!isGuideAuthorKey(g.author))||!guideSlug(g.slug)||!txt(g.title,200)||!txt(g.desc,500)||!guideSlug(g.kind)||!slugs(g.products)||!tuples(g.sections,2,40)||!g.sections.length||!tuples(g.links,2,40)||g.links.some(([u])=>!/^\/(?:guides|products|collections|delivery)\/[a-z0-9-]+$|^\/(?:contact|shipping|returns|delivery|products|collections|guides)$/.test(u))||
 (g.heading!==undefined&&!txt(g.heading,200))||(g.intro!==undefined&&!txt(g.intro,5000))||(g.category!==undefined&&!guideSlug(g.category))||(g.max!==undefined&&(!Number.isFinite(g.max)||Math.abs(g.max*100-Math.round(g.max*100))>0.00001||g.max<=0||g.max>1000000))||(g.exclude!==undefined&&!slugs(g.exclude))||(g.shades!==undefined&&!tuples(g.shades,3,30))||(g.image!==undefined&&!/^\/media\/(?:uploads|catalog)\/[a-zA-Z0-9._-]+\.(?:webp|png|jpg|jpeg)$/.test(g.image)))throw Error("Invalid guide fields");
 return {slug:g.slug,title:g.title,desc:g.desc,kind:g.kind,products:g.products,sections:g.sections,links:g.links,...(g.heading?{heading:g.heading}:{}),...(g.intro?{intro:g.intro}:{}),...(g.category?{category:g.category}:{}),...(g.max?{max:g.max}:{}),...(g.exclude?{exclude:g.exclude}:{}),...(g.shades?{shades:g.shades}:{}),...(g.image?{image:g.image}:{}),...(g.author?{author:g.author}:{})};
}
export async function publicGuides(){
 const rows=await prisma.guide.findMany({where:{archived:false,published:{not:Prisma.DbNull}},orderBy:{slug:"asc"},select:{published:true,publishedAt:true,slug:true}});
 return rows.map(r=>({...r.published as unknown as GuideContent,slug:r.slug,href:"/guides/"+r.slug,lastModified:r.publishedAt}));
}
export async function publicGuide(slug:string){const r=await prisma.guide.findUnique({where:{slug}});return r&&!r.archived&&r.published?{...r.published as unknown as GuideContent,slug:r.slug,href:"/guides/"+r.slug,lastModified:r.publishedAt}:undefined}
