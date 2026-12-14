import {createHmac} from "node:crypto";
import {isIP} from "node:net";
import {prisma} from "./index";
const namespaces=new Set(["login","login-account","owner-stepup","checkout","quote","track","upload","review-code","review-submit","analytics","shopping"]);
export function trustedClientIp(headers:{get(name:string):string|null}){
 const ip=headers.get("x-real-ip")?.trim()||"";
 return isIP(ip)?ip:"unknown";
}
export function rateBucket(key:string){
 const namespace=key.split(":",1)[0];
 if(!namespaces.has(namespace))throw Error("Unknown rate limit namespace");
 const secret=process.env.RATE_LIMIT_SECRET||process.env.AUTH_SECRET||process.env.NEXTAUTH_SECRET||process.env.ADMIN_API_SECRET;
 if(!secret||secret.length<32)throw Error("Rate limit secret unavailable");
 // Fixed-size per-namespace keyed slots bound storage even for arbitrary identities.
 return namespace+":"+createHmac("sha256",secret).update(key).digest("hex").slice(0,4);
}
export async function sharedRateLimit(opts:{key:string;limit:number;windowMs:number}){
 try{
  if(!Number.isInteger(opts.limit)||opts.limit<1||opts.limit>1000||!Number.isInteger(opts.windowMs)||opts.windowMs<1000||opts.windowMs>86400000)throw Error("Invalid rate limit");
  const key=rateBucket(opts.key);
  const result=await prisma.$queryRaw<{count:number;retryMs:number}[]>`
   INSERT INTO "rate_limit_buckets" ("key","count","expiresAt")
   VALUES (${key},1,CURRENT_TIMESTAMP + ${opts.windowMs} * interval '1 millisecond')
   ON CONFLICT ("key") DO UPDATE SET
    "count"=CASE WHEN "rate_limit_buckets"."expiresAt"<=CURRENT_TIMESTAMP THEN 1 ELSE LEAST("rate_limit_buckets"."count"+1,${opts.limit+1}) END,
    "expiresAt"=CASE WHEN "rate_limit_buckets"."expiresAt"<=CURRENT_TIMESTAMP THEN EXCLUDED."expiresAt" ELSE "rate_limit_buckets"."expiresAt" END
   RETURNING "count", GREATEST(0,CEIL(EXTRACT(EPOCH FROM ("expiresAt"-CURRENT_TIMESTAMP))*1000))::int AS "retryMs"`;
  const row=result[0];if(!row)throw Error("Rate counter missing");
  // Expired slots are reused. Occasional bounded cleanup avoids unbounded writes.
  if(key.endsWith("00"))await prisma.$executeRaw`DELETE FROM "rate_limit_buckets" WHERE "key" IN (SELECT "key" FROM "rate_limit_buckets" WHERE "expiresAt"<CURRENT_TIMESTAMP - interval '1 day' LIMIT 256)`;
  return {success:row.count<=opts.limit,remaining:Math.max(0,opts.limit-row.count),retryAfterMs:row.retryMs,unavailable:false};
 }catch{console.error("Shared rate limit unavailable");return {success:false,remaining:0,retryAfterMs:60000,unavailable:true};}
}
