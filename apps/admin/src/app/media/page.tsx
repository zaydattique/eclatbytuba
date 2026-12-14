import {requirePage} from "@/lib/access";
import {prisma} from "@eclat/db";
import {readdir} from "node:fs/promises";
import path from "node:path";
import {MediaLibrary} from "./MediaLibrary";
import {merchantPhotoUrl} from "@eclat/config";
export const metadata={title:"Media"};
export default async function MediaPage(){
 await requirePage("/media");
 const base=process.env.ECLAT_MEDIA_DIR,origin="https://eclatbytuba.store";
 const products=await prisma.product.findMany({select:{id:true,name:true,images:true,variants:{select:{name:true,imageUrl:true}}}});
 const usage=new Map<string,{id:string;name:string}[]>();
 for(const p of products)for(const ref of [...p.images.map(url=>({url,name:p.name})),...p.variants.map(v=>({url:v.imageUrl,name:p.name+" / "+v.name}))]){
  if(!ref.url)continue;
  const url=merchantPhotoUrl(ref.url);
  if(!url)continue;
  const key=new URL(url,origin).href,used=usage.get(key)||[];
  if(!used.some(x=>x.id===p.id&&x.name===ref.name))usage.set(key,[...used,{id:p.id,name:ref.name}]);
 }
 const rows:{url:string;name:string;used:{id:string;name:string}[];source:"stored"|"external"|"missing"}[]=[];
 let storageAvailable=!!base&&path.isAbsolute(base);
 if(storageAvailable)for(const folder of ["uploads","catalog"]){
  const files=await readdir(path.join(base!,folder),{withFileTypes:true}).catch(()=>{storageAvailable=false;return []});
  for(const f of files){if(!f.isFile()||!/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(f.name))continue;const url=origin+"/media/"+folder+"/"+f.name;rows.push({url,name:f.name,used:usage.get(url)||[],source:"stored"});usage.delete(url)}
 }
 for(const [url,used] of usage){const u=new URL(url);rows.push({url,name:u.pathname.split("/").pop()||"Image",used,source:u.origin===origin?"missing":"external"})}
 return <MediaLibrary rows={rows} storageAvailable={storageAvailable}/>;
}
