import assert from "node:assert/strict";
import {pbkdf2Sync} from "node:crypto";
import {authenticateAdmin,createSessionToken,verifySessionToken} from "../packages/auth/src/index";
async function main(){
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
