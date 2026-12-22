import {publicGuides,publishedSeoPages} from "@eclat/db";
import { MetadataRoute } from "next";
import { siteConfig,guideContributor,resolveGuideAuthor } from "@eclat/config";
import { getAllProducts, getCategories } from "@/lib/products";

import {cities} from "@/lib/delivery-cities";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const [directory,editorial]=await Promise.all([publicGuides(),publishedSeoPages()]);
  const guideDirectory=directory.filter(g=>editorial.get(g.href)?.published?.indexable!==false).map(g=>{
   const modified=editorial.get(g.href)?.publishedAt;
   return {...g,lastModified:modified&&(!g.lastModified||Date.parse(modified)>g.lastModified.getTime())?new Date(modified):g.lastModified};
  });
  const pageDate=(path:string)=>{const date=editorial.get(path)?.publishedAt;return date?{lastModified:new Date(date)}:{}};

  const staticPages: MetadataRoute.Sitemap = [
    ...(guideDirectory.some(g=>resolveGuideAuthor(g)==="zaid-attique")?[{url:base+guideContributor.path}]:[]),
 ...guideDirectory.map(g=>({url:base+g.href,...(g.lastModified?{lastModified:g.lastModified}:{}),...(g.image?{images:[base+g.image]}:{})})),
    {url:base+"/delivery",...pageDate("/delivery")}, ...cities.filter(c=>editorial.get("/delivery/"+c.slug)?.published?.indexable!==false).map(c=>({url:base+"/delivery/"+c.slug,...pageDate("/delivery/"+c.slug)})),
    {url:base+"/basket-planner",...pageDate("/basket-planner")},
    { url: base, ...pageDate("/"), changeFrequency: "daily", priority: 1 },
    { url: `${base}/collections`, ...pageDate("/collections"), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/products`, ...pageDate("/products"), changeFrequency: "daily", priority: 0.95 },
    { url: `${base}/about`, ...pageDate("/about"), changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/shipping`, ...pageDate("/shipping"), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/returns`, ...pageDate("/returns"), changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, ...pageDate("/contact"), changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacy`, ...pageDate("/privacy"), changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, ...pageDate("/terms"), changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/site-map`, changeFrequency: "weekly", priority: 0.4 },
    { url: `${base}/guides`, ...pageDate("/guides"), changeFrequency: "weekly", priority: 0.8 },

  ];

  {
    const [products, categories] = await Promise.all([
      getAllProducts(),
      getCategories(),
    ]);

    const productPages: MetadataRoute.Sitemap = products.filter(p=>p.metadata?.editorial?.indexable!==false).map((p) => ({
      url: `${base}/products/${p.slug}`,
      ...(p.updatedAt?{lastModified:p.updatedAt}:{}),
      
      changeFrequency: "weekly" as const,
      priority: p.isFeatured ? 0.9 : 0.75,
    }));

    const collectionPages: MetadataRoute.Sitemap = (categories as any[]).filter(c=>editorial.get("/collections/"+c.slug)?.published?.indexable!==false).map(
      (c) => ({
        url: `${base}/collections/${c.slug}`,
        ...pageDate("/collections/"+c.slug),
        
        changeFrequency: "weekly" as const,
        priority: 0.85,
      })
    );

    return [...staticPages, ...collectionPages, ...productPages];
  }
}
