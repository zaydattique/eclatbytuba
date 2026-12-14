import assert from "node:assert/strict";
import {prisma,sharedRateLimit,rateBucket,trustedClientIp} from "../packages/db/src/index";
async function main(){
 const db=new URL(process.env.DATABASE_URL||"");
 if(process.env.CI!=="true"||db.hostname!=="127.0.0.1"||db.pathname!=="/eclat_test")throw Error("Disposable database required.");
 const opts={key:"checkout:ci-shared-counter",limit:3,windowMs:120000};
 if(process.argv.includes("--second-process")){
  assert.equal((await sharedRateLimit(opts)).success,false);
  await prisma.rateLimitBucket.deleteMany({where:{key:rateBucket(opts.key)}});
  console.log("Counter retained across independent process");return;
 }
 assert.equal(trustedClientIp(new Headers({"x-real-ip":"192.0.2.42","x-forwarded-for":"203.0.113.42"})),"192.0.2.42");
 assert.equal(trustedClientIp(new Headers({"x-forwarded-for":"203.0.113.42"})),"unknown");
 assert.equal(trustedClientIp(new Headers({"x-real-ip":"192.0.2.1, 203.0.113.1"})),"unknown");
 assert.match(rateBucket("login-account:fixture@example.test"),/^login-account:[a-f0-9]{4}$/);
 await prisma.rateLimitBucket.deleteMany({where:{key:rateBucket(opts.key)}});
 const results=await Promise.all(Array.from({length:8},()=>sharedRateLimit(opts)));
 assert.equal(results.filter(x=>x.success).length,3);
 assert.equal(results.some(x=>x.unavailable),false);
 const expiry={key:"track:ci-expiry-counter",limit:1,windowMs:1000};
 await prisma.rateLimitBucket.deleteMany({where:{key:rateBucket(expiry.key)}});
 assert.equal((await sharedRateLimit(expiry)).success,true);
 assert.equal((await sharedRateLimit(expiry)).success,false);
 await new Promise(r=>setTimeout(r,1150));
 assert.equal((await sharedRateLimit(expiry)).success,true);
 console.log("Shared concurrency, TTL and trusted-header assertions passed");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());
