/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader:false,
  ...(process.env.ECLAT_LOW_MEMORY_BUILD==="1"?{experimental:{cpus:1}}:{}),
  transpilePackages: ["@eclat/ui","@eclat/config","@eclat/db","@eclat/auth","@eclat/emails"],
  images: {
    // Recovered catalogue WebP files are already resized; serve them directly from Nginx.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "cdn.shopify.com" },
      ...(process.env.NEXT_PUBLIC_APP_URL ? [{protocol:"https",hostname:new URL(process.env.NEXT_PUBLIC_APP_URL).hostname,pathname:"/media/**"}] : []),
      { protocol: "https", hostname: "**.shopify.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    // Legacy Shopify URLs observed in Search Console; preserve relevant destinations.
    return [
      {source:"/collections/all",destination:"/products",statusCode:301},
      {source:"/collections/eye-makeup",destination:"/collections/eyes",statusCode:301},
      {source:"/pages/eyes",destination:"/collections/eyes",statusCode:301},
      {source:"/collections/lips",destination:"/collections/lip-gloss",statusCode:301},
      {source:"/pages/lips",destination:"/collections/lip-gloss",statusCode:301},
      {source:"/pages/face",destination:"/collections/face",statusCode:301},
    ];
  },
  async headers() {
    return [
      ...["/cart/:path*","/checkout/:path*","/wishlist/:path*","/track/:path*","/login/:path*","/account/:path*"].map(source=>({source,headers:[{key:"X-Robots-Tag",value:"noindex, follow"},{key:"Cache-Control",value:"private, no-store"}]})),
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Strict-Transport-Security", value: "max-age=86400" },
          { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
