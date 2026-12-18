import assert from "node:assert/strict";
import {pbkdf2Sync} from "node:crypto";
import {authenticateAdmin,createSessionToken,verifySessionToken} from "../packages/auth/src/index";
async function main(){
 // The HTTP listener used by isolated QA is not a valid public merchant origin.
 process.env.NEXT_PUBLIC_APP_URL="https://eclat.example.test";
 const {merchantPhotoUrl,validMerchantGtin}=await import("../packages/config/src/merchant");
 assert.equal(merchantPhotoUrl("/media/uploads/sample.jpg"),"https://eclat.example.test/media/uploads/sample.jpg");
 assert.equal(merchantPhotoUrl("https://eclat.example.test/media/uploads/sample.jpg"),"https://eclat.example.test/media/uploads/sample.jpg");
 assert.equal(merchantPhotoUrl("http://eclat.example.test/media/uploads/sample.jpg"),null);
 assert.equal(merchantPhotoUrl("http://localhost:3000/media/uploads/sample.jpg"),null);
 assert.equal(merchantPhotoUrl("http://cdn.shopify.com/s/files/1/0765/0679/1981/files/sample.png"),null);
 assert.ok(merchantPhotoUrl("https://cdn.shopify.com/s/files/1/0765/0679/1981/files/sample.png?v=123"));
 assert.equal(merchantPhotoUrl("https://cdn.shopify.com/s/files/1/0000/0000/0000/files/sample.png"),null);
 assert.equal(merchantPhotoUrl("https://cdn.shopify.com.evil.test/s/files/1/0765/0679/1981/files/sample.png"),null);
 assert.equal(merchantPhotoUrl("https://user:pass@cdn.shopify.com/s/files/1/0765/0679/1981/files/sample.png"),null);
 assert.equal(merchantPhotoUrl("https://cdn.shopify.com/s/files/1/0765/0679/1981/files/sample.png?token=secret"),null);
 assert.equal(validMerchantGtin("4006381333931"),true);
 assert.equal(validMerchantGtin("4006381333932"),false);
 const p="isolated-ci-password-long";
 const salt=Buffer.alloc(16,1);
 process.env.ADMIN_EMAIL="owner@example.test";
 process.env.ADMIN_PASSWORD_HASH="pbkdf2-sha256$600000$"+salt.toString("hex")+"$"+pbkdf2Sync(p,salt,600000,32,"sha256").toString("hex");
 const user=await authenticateAdmin("OWNER@example.test",p);assert.ok(user);assert.equal(user.role,"SUPER_ADMIN");
 assert.equal(await authenticateAdmin("owner@example.test","wrong"),null);
 assert.equal(await authenticateAdmin("other@example.test",p),null);
 const token=await createSessionToken(user);assert.equal((await verifySessionToken(token))?.email,user.email);
 assert.equal(await verifySessionToken(token+"x"),null);
 delete process.env.ADMIN_PASSWORD_HASH;assert.equal(await authenticateAdmin("owner@example.test",p),null);
 console.log("Owner login and signed session checks passed");
}
main().catch(e=>{console.error(e);process.exitCode=1});
