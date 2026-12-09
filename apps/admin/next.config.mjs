/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader:false,
  images:{unoptimized:true},
  async headers(){return [{source:"/(.*)",headers:[
    {key:"X-Frame-Options",value:"DENY"},
    {key:"X-Content-Type-Options",value:"nosniff"},
    {key:"Referrer-Policy",value:"no-referrer"},
    {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
    {key:"X-Robots-Tag",value:"noindex, nofollow"},
    {key:"Cache-Control",value:"private, no-store"},
  ]}]},
  transpilePackages: ["@eclat/ui", "@eclat/config", "@eclat/db", "@eclat/auth"],
  typescript: {
    // Surface real errors; do not ignore
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
