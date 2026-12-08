import {prisma} from "./index";
async function main(){
 const groups=await prisma.emailJob.groupBy({by:["status","kind"],_count:{_all:true}});
 console.log(JSON.stringify(groups,null,2));
}
main().catch(()=>{console.error("Cannot read queue status");process.exitCode=1}).finally(()=>prisma.$disconnect());
