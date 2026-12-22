import Link from "next/link";
import {getSeoPage,existingSeoPath,resolveSeoRedirect} from "@eclat/db";
import {siteConfig} from "@eclat/config";
import {permanentRedirect} from "next/navigation";
import type {ProductEditorial} from "@eclat/db";
import type {Metadata} from "next";

export async function editorialMetadata(path:string,base:Metadata):Promise<Metadata>{
 const page=(await getSeoPage(path))?.published;
 if(!page)return base;
 return {...base,title:{absolute:page.title},description:page.description,
  alternates:{canonical:siteConfig.url+path},robots:{index:page.indexable,follow:true},
  openGraph:{...base.openGraph,title:page.title,description:page.description,url:siteConfig.url+path},
  twitter:{...base.twitter,title:page.title,description:page.description}};
}
export async function SeoHeading({path,fallback}:{path:string;fallback:string}){
 return (await getSeoPage(path))?.published?.heading||fallback;
}
export async function SeoSections({path}:{path:string}){
 const page=(await getSeoPage(path))?.published;if(!page)return null;
 const links=[];
 for(const link of page.links)if(await existingSeoPath(link.path))links.push(link);
 return <section className="mt-5 space-y-3 rounded-2xl border border-[#EAD2DA] bg-white p-4">
  {page.intro&&<p className="text-sm leading-relaxed">{page.intro}</p>}
  {page.sections.map((s,i)=><section key={i}><h2 className="font-semibold text-[#792845]">{s.heading}</h2><p className="mt-1 whitespace-pre-wrap text-sm">{s.body}</p></section>)}
  {page.faqs.map((f,i)=><section key={i}><h2 className="font-semibold text-[#792845]">{f.question}</h2><p className="mt-1 text-sm">{f.answer}</p></section>)}
  {!!links.length&&<nav aria-label="Related reading" className="flex flex-wrap gap-3">{links.map(l=><Link prefetch={false} key={l.path} href={l.path} className="text-sm text-[#792845] underline">{l.label}</Link>)}</nav>}
 </section>;
}
export async function redirectLegacy(path:string):Promise<never>{
 const destination=await resolveSeoRedirect(path);
 if(destination)permanentRedirect(destination);
 const {notFound}=await import("next/navigation");return notFound();
}

export async function ProductSections({content}:{content?:ProductEditorial}){
 if(!content)return null;
 const links=[];
 for(const link of content.links||[])if(await existingSeoPath(link.path))links.push(link);
 return <section className="mt-3 space-y-3 rounded-xl border border-[#EAD2DA] bg-white p-3">
  {(content.sections||[]).map((s,i)=><section key={i}><h2 className="font-semibold text-[#792845]">{s.heading}</h2><p className="whitespace-pre-wrap text-sm">{s.body}</p></section>)}
  {!!links.length&&<nav aria-label="Related reading" className="flex flex-wrap gap-3">{links.map(l=><Link key={l.path} href={l.path} className="text-sm text-[#792845] underline">{l.label}</Link>)}</nav>}
 </section>;
}
