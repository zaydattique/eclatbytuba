import {spawn} from "node:child_process";
import path from "node:path";
let running=0;
export class MediaBusy extends Error{}
export class InvalidImage extends Error{}
export function canonicalMediaOrigin(value=process.env.NEXT_PUBLIC_APP_URL){
 try{const url=new URL(value||"");return url.origin==="https://eclatbytuba.store"&&url.pathname==="/"&&!url.username&&!url.password&&!url.search&&!url.hash?url.origin:null}catch{return null}
}
export async function sanitizeImage(buffer:Buffer,format:string):Promise<Buffer>{
 if(running>=1)throw new MediaBusy();
 running++;
 try{return await new Promise<Buffer>((resolve,reject)=>{
  const child=spawn("/usr/bin/python3",[path.join(process.cwd(),"scripts","sanitize-image.py"),format],{stdio:["pipe","pipe","ignore"],env:{NODE_ENV:"production",PATH:"/usr/bin:/bin",PYTHONNOUSERSITE:"1"}});
  const chunks:Buffer[]=[];let length=0,failed=false;
  const timeout=setTimeout(()=>{failed=true;child.kill("SIGKILL")},15000);
  child.stdout.on("data",(chunk:Buffer)=>{length+=chunk.length;if(length>10*1024*1024){failed=true;child.kill("SIGKILL")}else chunks.push(chunk)});
  child.stdin.on("error",()=>{});
  child.on("error",()=>{clearTimeout(timeout);reject(new MediaBusy())});
  child.on("close",code=>{clearTimeout(timeout);if(failed||code!==0||length<12){reject(code===2?new InvalidImage():new MediaBusy());return}resolve(Buffer.concat(chunks))});
  child.stdin.end(buffer);
 })}finally{running--}
}
