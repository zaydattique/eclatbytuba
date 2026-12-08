import {readFile} from "node:fs/promises";
import {prisma} from "./index";
async function main(){
  const file=process.argv[2]; if(!file)throw new Error("Pass a reviewed recovery.json file");
  const report=JSON.parse(await readFile(file,"utf8")) as {images:Record<string,{status:string;mediaUrl?:string}>};
  const mappings=new Map(Object.entries(report.images).filter(([url,row])=>url.startsWith("https://cdn.shopify.com/")&&row.status==="recovered"&&/^\/media\/catalog\/[a-f0-9]{32}\.webp$/.test(row.mediaUrl||"")).map(([url,row])=>[url,row.mediaUrl!]));
  const products=await prisma.product.findMany({select:{id:true,slug:true,images:true}});
  let updated=0;
  for(const p of products){
    const images=p.images.map(url=>mappings.get(url)||url);
    if(JSON.stringify(images)===JSON.stringify(p.images))continue;
    // Compare-and-set: do not overwrite images edited after the initial read.
    if(process.env.APPLY_MEDIA_RECOVERY==="true"){
      const result=await prisma.product.updateMany({where:{id:p.id,images:{equals:p.images}},data:{images}});
      updated+=result.count;
    }else console.log("Would update",p.slug);
  }
  console.log("Updated",updated,"products. Dry-run unless APPLY_MEDIA_RECOVERY=true.");
}
main().catch(()=>{console.error("Media recovery application failed");process.exitCode=1;}).finally(()=>prisma.$disconnect());
