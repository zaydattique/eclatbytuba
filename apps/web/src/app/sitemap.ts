import {buyingGuides} from "@/lib/buying-guides";
import { MetadataRoute } from "next";
import { siteConfig } from "@eclat/config";
import { getAllProducts, getCategories } from "@/lib/products";

import {cities} from "@/lib/delivery-cities";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;

  const staticPages: MetadataRoute.Sitemap = [
 ...buyingGuides.map(g=>({url:base+"/guides/"+g.slug})),
    {url:base+"/delivery"}, {url:base+"/guides/rhode-vs-kiko"}, ...cities.map(c=>({url:base+"/delivery/"+c.slug})),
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
    {
      url: `${base}/guides/rhode-lip-peptide-pakistan`,
      
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${base}/guides/kiko-3d-hydra-pakistan`,
      
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${base}/guides/lip-sets-under-2000`,
      
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${base}/guides/everyday-glam-kit`,
      
      changeFrequency: "weekly",
      priority: 0.75,
    },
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
