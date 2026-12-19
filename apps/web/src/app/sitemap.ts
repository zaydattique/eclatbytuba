import {publicGuides} from "@eclat/db";
import { MetadataRoute } from "next";
import { siteConfig,guideContributor,resolveGuideAuthor } from "@eclat/config";
import { getAllProducts, getCategories } from "@/lib/products";

import {cities} from "@/lib/delivery-cities";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const guideDirectory=await publicGuides();

  const staticPages: MetadataRoute.Sitemap = [
    ...(guideDirectory.some(g=>resolveGuideAuthor(g)==="zaid-attique")?[{url:base+guideContributor.path}]:[]),
 ...guideDirectory.map(g=>({url:base+g.href,...(g.lastModified?{lastModified:g.lastModified}:{}),...(g.image?{images:[base+g.image]}:{})})),
    {url:base+"/delivery"}, ...cities.map(c=>({url:base+"/delivery/"+c.slug})),
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/collections`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.95 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/shipping`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/returns`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/site-map`, changeFrequency: "weekly", priority: 0.4 },
    { url: `${base}/guides`, changeFrequency: "weekly", priority: 0.8 },

  ];

  {
    const [products, categories] = await Promise.all([
      getAllProducts(),
      getCategories(),
    ]);

    const productPages: MetadataRoute.Sitemap = products.map((p) => ({
      url: `${base}/products/${p.slug}`,
      ...(p.updatedAt?{lastModified:p.updatedAt}:{}),
      
      changeFrequency: "weekly" as const,
      priority: p.isFeatured ? 0.9 : 0.75,
    }));

    const collectionPages: MetadataRoute.Sitemap = (categories as any[]).map(
      (c) => ({
        url: `${base}/collections/${c.slug}`,
        
        changeFrequency: "weekly" as const,
        priority: 0.85,
      })
    );

    return [...staticPages, ...collectionPages, ...productPages];
  }
}
