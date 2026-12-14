import {prisma,Prisma} from "@eclat/db";
const KEY="owner-session-v1";
export function readOwnerVersion(value:unknown){if(value===undefined)return 0;if(typeof value!=="number"||!Number.isSafeInteger(value)||value<0)throw Error("Invalid owner session version");return value}
export async function ownerSessionVersion(){const row=await prisma.setting.findUnique({where:{key:KEY},select:{value:true}});return readOwnerVersion(row?.value)}
export async function revokeOwnerSessions(actor:string,expected:number){
 return prisma.$transaction(async tx=>{
  const row=await tx.setting.findUnique({where:{key:KEY},select:{value:true}});
  const current=readOwnerVersion(row?.value);
  if(current!==expected)throw Error("Session already revoked");
  const next=current+1;
  await tx.setting.upsert({where:{key:KEY},create:{key:KEY,value:next},update:{value:next}});
  await tx.adminAudit.create({data:{actor,action:"OWNER_SESSIONS_REVOKED",target:"owner",detail:{previous:current,version:next}}});
  return next;
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}
