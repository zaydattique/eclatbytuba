import {workReviewCodes} from "./review-verification";
import {prisma} from "./index";
import {sendQueuedOrderEmail,smtpConfigured} from "@eclat/emails";
async function work(){
  if(!smtpConfigured())throw new Error("Email worker is not configured");
  const now=new Date();
  const available={OR:[{status:"PENDING",nextAttempt:{lte:now}},{status:"SENDING",lockedUntil:{lte:now}}]};
  const jobs=await prisma.emailJob.findMany({where:available,orderBy:{createdAt:"asc"},take:10});
  async function processJob(job:typeof jobs[number]){
    // SMTP does not guarantee deduplication. An expired in-flight job is ambiguous.
    if(job.status==="SENDING"){
      await prisma.emailJob.updateMany({where:{id:job.id,attempts:job.attempts,...available},data:{status:"FAILED",lastError:"SMTP outcome unknown; reconcile before resending",lockedUntil:null}});return;
    }
    const locked=await prisma.emailJob.updateMany({where:{id:job.id,attempts:job.attempts,...available},data:{status:"SENDING",attempts:{increment:1},lockedUntil:new Date(Date.now()+120000)}});
    if(locked.count!==1)return;
    const fence={id:job.id,status:"SENDING",attempts:job.attempts+1};
    try{
      const order=await prisma.order.findUniqueOrThrow({where:{id:job.orderId},include:{items:{include:{product:{select:{slug:true}}}}}});
      const providerId=await sendQueuedOrderEmail(order,job.kind,job.id);
      await prisma.emailJob.updateMany({where:fence,data:{status:"SENT",providerId,sentAt:new Date(),lockedUntil:null,lastError:null}});
    }catch(e){
      const attempts=job.attempts+1;
      const retry=e instanceof Error&&e.message==="SMTP_RETRY";
      await prisma.emailJob.updateMany({where:fence,data:{status:!retry||attempts>=8?"FAILED":"PENDING",nextAttempt:new Date(Date.now()+Math.min(3600000,60000*2**(attempts-1))),lockedUntil:null,lastError:retry?"SMTP temporary failure":e instanceof Error&&e.message==="SMTP_REJECTED"?"SMTP rejected; check mailbox configuration":"SMTP outcome unknown; reconcile before resending"}});
    }
  }
  for(let i=0;i<jobs.length;i+=2)await Promise.all(jobs.slice(i,i+2).map(processJob));
  await workReviewCodes();
  const [pending,failed,oldest]=await Promise.all([prisma.emailJob.count({where:{status:{in:["PENDING","SENDING"]}}}),prisma.emailJob.count({where:{status:"FAILED"}}),prisma.emailJob.findFirst({where:{status:{in:["PENDING","SENDING"]}},orderBy:{createdAt:"asc"},select:{createdAt:true}})]);
  console.info("Email queue",JSON.stringify({pending,failed,oldestAgeSeconds:oldest?Math.max(0,Math.floor((Date.now()-oldest.createdAt.getTime())/1000)):0}));
}
work().catch(()=>{console.error("Email worker failed");process.exitCode=1;}).finally(()=>prisma.$disconnect());
