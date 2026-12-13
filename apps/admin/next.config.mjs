/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader:false,
  ...(process.env.ECLAT_LOW_MEMORY_BUILD==="1"?{experimental:{cpus:1}}:{}),
  images:{unoptimized:true},
  async headers(){return [{source:"/(.*)",headers:[
    {key:"X-Frame-Options",value:"DENY"},
    {key:"Strict-Transport-Security",value:"max-age=86400"},
    {key:"Content-Security-Policy",value:"base-uri 'self'; object-src 'none'; frame-ancestors 'none'"},
    {key:"X-Content-Type-Options",value:"nosniff"},
    {key:"Referrer-Policy",value:"no-referrer"},
    {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
    {key:"X-Robots-Tag",value:"noindex, nofollow"},
    {key:"Cache-Control",value:"private, no-store"},
  ]}]},
  transpilePackages: ["@eclat/ui", "@eclat/config", "@eclat/db", "@eclat/auth", "@eclat/emails"],
  typescript: {
    // Surface real errors; do not ignore
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
