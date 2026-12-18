import assert from "node:assert/strict";
import {releaseRevision} from "../apps/web/src/lib/release-revision";
const sha="a".repeat(40);
const dir="/opt/eclatbytuba/releases/"+sha+"/apps/web";
assert.equal(releaseRevision(dir),sha);
for(const path of ["/opt/eclatbytuba/current/apps/web","/tmp/"+sha+"/apps/web",dir+"/extra",dir.replace("web","admin"),dir.replace(sha,"bad"),dir.replace(sha,sha.toUpperCase()),"/opt/eclatbytuba/releases/.build-"+sha+".123/apps/web"])assert.equal(releaseRevision(path),null);
console.log("PASS: release revision reports only the actual native web release directory (8 assertions).");
