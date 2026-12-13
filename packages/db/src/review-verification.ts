import {createHash,randomBytes,randomUUID} from "node:crypto";
import {prisma} from "./index";
import {sendReviewVerificationEmail} from "@eclat/emails";

const MINUTE=60000;
export const reviewCodeHash=(id:string,code:string)=>createHash("sha256").update(id+":"+code.toUpperCase()).digest("hex");
export async function requestReviewCode(productId:string,email:string){
  const id=randomUUID(),now=new Date(),hour=new Date(now.getTime()-60*MINUTE);
  // Serialize issuance across workers; a global cap also protects the mailbox.
  await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(4821,1301)::text AS locked`;
    const order=await tx.order.findFirst({where:{email,status:"DELIVERED",items:{some:{productId,product:{isActive:true}}},reviews:{none:{productId}}},select:{id:true},orderBy:{createdAt:"desc"}});
    if(!order)return;
    const recent=await tx.reviewChallenge.count({where:{order:{email},createdAt:{gte:hour}}});
    const global=await tx.reviewChallenge.count({where:{createdAt:{gte:hour}}});
    const cooldown=await tx.reviewChallenge.findFirst({where:{order:{email},productId,createdAt:{gte:new Date(now.getTime()-90_000)}}});
    if(recent>=5||global>=50||cooldown)return;
    await tx.reviewChallenge.updateMany({where:{orderId:order.id,productId,status:{in:["PENDING","SENDING","SENT"]}},data:{status:"EXPIRED",codeHash:null}});
    await tx.reviewChallenge.create({data:{id,orderId:order.id,productId,expiresAt:new Date(now.getTime()+10*MINUTE)}});
  });
  // Identical response shape even when there is no eligible order.
  return id;
}
export async function submitVerifiedReview(input:{requestId:string;productId:string;code:string;authorName:string;rating:number;body:string}){
  return prisma.$transaction(async tx=>{
    const now=new Date();
    const key={id:input.requestId,productId:input.productId,status:"SENT",expiresAt:{gt:now},attempts:{lt:5}};
    // A wrong guess consumes an attempt; an accepted code is single-use.
    const consumed=await tx.reviewChallenge.updateMany({where:{...key,codeHash:reviewCodeHash(input.requestId,input.code)},data:{status:"USED",codeHash:null}});
    if(consumed.count!==1){
      await tx.reviewChallenge.updateMany({where:key,data:{attempts:{increment:1}}});
      return false;
    }
    const challenge=await tx.reviewChallenge.findUniqueOrThrow({where:{id:input.requestId}});
    const order=await tx.order.findFirst({where:{id:challenge.orderId,status:"DELIVERED",items:{some:{productId:input.productId,product:{isActive:true}}}},select:{id:true,email:true}});
    if(!order)return false;
    // Existing unique product/order constraint prevents duplicate reviews.
    const result=await tx.review.createMany({data:[{productId:input.productId,orderId:order.id,authorEmail:order.email,authorName:input.authorName,rating:input.rating,body:input.body,isApproved:false}],skipDuplicates:true});
    return result.count===1;
  });
}
export async function workReviewCodes(){
  const now=new Date();
  await prisma.reviewChallenge.updateMany({where:{OR:[{expiresAt:{lte:now}},{status:"SENDING",createdAt:{lt:new Date(now.getTime()-10*MINUTE)}}],status:{in:["PENDING","SENDING","SENT"]}},data:{status:"EXPIRED",codeHash:null}});
  await prisma.reviewChallenge.deleteMany({where:{createdAt:{lt:new Date(now.getTime()-24*60*MINUTE)}}});
  const jobs=await prisma.reviewChallenge.findMany({where:{status:"PENDING",expiresAt:{gt:now}},include:{order:{select:{email:true,status:true}},product:{select:{name:true,isActive:true}}},take:5,orderBy:{createdAt:"asc"}});
  for(const job of jobs){
    const claim=await prisma.reviewChallenge.updateMany({where:{id:job.id,status:"PENDING",expiresAt:{gt:new Date()}},data:{status:"SENDING"}});
    if(claim.count!==1)continue;
    try{
      if(job.order.status!=="DELIVERED"||!job.product.isActive)throw Error("Not eligible");
      const code=randomBytes(6).toString("hex").toUpperCase();
      await sendReviewVerificationEmail(job.order.email,code,job.id);
      await prisma.reviewChallenge.updateMany({where:{id:job.id,status:"SENDING"},data:{status:"SENT",codeHash:reviewCodeHash(job.id,code),expiresAt:new Date(Date.now()+15*MINUTE)}});
    }catch{
      // SMTP outcomes can be ambiguous; never automatically send duplicate codes.
      await prisma.reviewChallenge.updateMany({where:{id:job.id,status:"SENDING"},data:{status:"FAILED",codeHash:null}});
    }
  }
}
