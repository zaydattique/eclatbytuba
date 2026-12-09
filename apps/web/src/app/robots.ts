import { MetadataRoute } from "next";
import { siteConfig } from "@eclat/config";

export default function robots(): MetadataRoute.Robots {
  const base = siteConfig.url;
  return {
    rules: ["*","OAI-SearchBot","Googlebot","bingbot"].map(userAgent=>({
      userAgent,allow:"/",
      disallow:["/api/","/cart","/checkout","/login","/account","/wishlist","/track"]
    })),
    sitemap: [`${base}/sitemap.xml`, `${base}/sitemap-images.xml`],
  };
}
