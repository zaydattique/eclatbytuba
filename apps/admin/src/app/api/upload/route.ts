import {NextRequest,NextResponse} from "next/server";
import {writeFile,mkdir} from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";
import {validateImageFile} from "@eclat/ui";
import {requireAdminSession} from "@/lib/access";
import {sharedRateLimit,trustedClientIp} from "@eclat/db";
import {canonicalMediaOrigin,sanitizeImage,InvalidImage,MediaBusy} from "@/lib/sanitize-image";
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:NextRequest){
 try{
  const actor=await requireAdminSession(req);if(!actor)return reply({error:"Unauthorized"},401);
  const limit=await sharedRateLimit({key:"upload:"+trustedClientIp(req.headers)+":"+actor.id,limit:20,windowMs:3600000});
  if(!limit.success)return reply({error:"Upload temporarily limited."},limit.unavailable?503:429);
  const origin=canonicalMediaOrigin(),media=process.env.ECLAT_MEDIA_DIR;
  if(!origin||!media||!path.isAbsolute(media))return reply({error:"Media storage unavailable."},503);
  const length=Number(req.headers.get("content-length"));
  if(!Number.isFinite(length)||length<=0||length>11*1024*1024)return reply({error:"Invalid upload size."},413);
  const form=await req.formData().catch(()=>null),file=form?.get("file");
  if(!(file instanceof File)||form?.getAll("file").length!==1)return reply({error:"Select one image."},400);
  const error=validateImageFile({type:file.type,size:file.size});if(error)return reply({error},400);
  const formats:Record<string,string>={"image/jpeg":"JPEG","image/png":"PNG","image/webp":"WEBP"};
  const format=formats[file.type];if(!format||file.size>10*1024*1024)return reply({error:"Only PNG, JPEG and WebP up to 10 MB are allowed."},400);
  const buffer=await sanitizeImage(Buffer.from(await file.arrayBuffer()),format);
  const dir=path.join(media,"uploads"),filename=randomUUID()+".webp";
  await mkdir(dir,{recursive:true});
  await writeFile(path.join(dir,filename),buffer,{flag:"wx",mode:0o644});
  return reply({url:origin+"/media/uploads/"+filename,filename});
 }catch(e){if(e instanceof InvalidImage)return reply({error:"Invalid image, unsupported animation, or dimensions exceed the limit."},400);if(e instanceof MediaBusy)return reply({error:"Image decoder temporarily unavailable. Try again."},503);console.error("Upload unavailable",e instanceof Error?e.name:"Unknown");return reply({error:"Upload unavailable."},503)}
}
