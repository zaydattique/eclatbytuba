import {workReviewCodes} from "./review-verification";
import {prisma} from "./index";
import {sendQueuedOrderEmail,smtpConfigured} from "@eclat/emails";
async function work(){
  if(!smtpConfigured())throw new Error("Email worker is not configured");
  const now=new Date();
  const available={OR:[{status:"PENDING",nextAttempt:{lte:now}},{status:"SENDING",lockedUntil:{lte:now}}]};
  const jobs=await prisma.emailJob.findMany({where:available,orderBy:{createdAt:"asc"},take:25});
  for(const job of jobs){
    // SMTP does not guarantee deduplication. An expired in-flight job is ambiguous.
    if(job.status==="SENDING"){
      await prisma.emailJob.updateMany({where:{id:job.id,attempts:job.attempts,...available},data:{status:"FAILED",lastError:"SMTP outcome unknown; reconcile before resending",lockedUntil:null}});continue;
    }
    const locked=await prisma.emailJob.updateMany({where:{id:job.id,attempts:job.attempts,...available},data:{status:"SENDING",attempts:{increment:1},lockedUntil:new Date(Date.now()+120000)}});
    if(locked.count!==1)continue;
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
  await workReviewCodes();
}
work().catch(()=>{console.error("Email worker failed");process.exitCode=1;}).finally(()=>prisma.$disconnect());
