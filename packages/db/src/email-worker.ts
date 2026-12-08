import {prisma} from "./index";
import {sendQueuedOrderEmail} from "@eclat/emails";
async function work(){
  if(!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM||!process.env.MERCHANT_ORDER_EMAIL)throw new Error("Email worker is not configured");
  const now=new Date();
  const available={OR:[{status:"PENDING",nextAttempt:{lte:now}},{status:"SENDING",lockedUntil:{lte:now}}]};
  const jobs=await prisma.emailJob.findMany({where:available,orderBy:{createdAt:"asc"},take:25});
  for(const job of jobs){
    // Resend idempotency keys are time limited; do not automatically replay ambiguous old sends.
    if(job.attempts>0&&Date.now()-job.createdAt.getTime()>20*60*60*1000){
      await prisma.emailJob.updateMany({where:{id:job.id,attempts:job.attempts,...available},data:{status:"FAILED",lastError:"Manual reconciliation required",lockedUntil:null}});continue;
    }
    const locked=await prisma.emailJob.updateMany({where:{id:job.id,attempts:job.attempts,...available},data:{status:"SENDING",attempts:{increment:1},lockedUntil:new Date(Date.now()+120000)}});
    if(locked.count!==1)continue;
    const fence={id:job.id,status:"SENDING",attempts:job.attempts+1};
    try{
      const order=await prisma.order.findUniqueOrThrow({where:{id:job.orderId},include:{items:true}});
      const providerId=await sendQueuedOrderEmail(order,job.kind,job.id);
      await prisma.emailJob.updateMany({where:fence,data:{status:"SENT",providerId,sentAt:new Date(),lockedUntil:null,lastError:null}});
    }catch(e){
      const attempts=job.attempts+1;
      await prisma.emailJob.updateMany({where:fence,data:{status:attempts>=8?"FAILED":"PENDING",nextAttempt:new Date(Date.now()+Math.min(3600000,60000*2**(attempts-1))),lockedUntil:null,lastError:e instanceof Error&&/^Email provider HTTP \d+$/.test(e.message)?e.message:"Email delivery attempt failed"}});
    }
  }
}
work().catch(()=>{console.error("Email worker failed");process.exitCode=1;}).finally(()=>prisma.$disconnect());
