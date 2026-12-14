import {NextRequest,NextResponse} from "next/server";
import {SESSION_COOKIE} from "@eclat/auth";
import {requireAdminSession} from "@/lib/access";
import {verifyOwnerStepup} from "@/lib/owner-stepup";
import {revokeOwnerSessions} from "@/lib/owner-session";
const headers={"Cache-Control":"no-store"};
export async function POST(req:NextRequest){
 try{
  const actor=await requireAdminSession(req);
  if(!actor||actor.role!=="SUPER_ADMIN")return NextResponse.json({error:"Forbidden"},{status:403,headers});
  const b=await req.json().catch(()=>null);
  const check=await verifyOwnerStepup(actor,b?.ownerPassword,req.headers);
  if(!check.ok)return NextResponse.json({error:"Owner verification failed or temporarily unavailable."},{status:check.status,headers});
  await revokeOwnerSessions(actor.id,actor.sessionVersion!);
  const response=NextResponse.json({ok:true},{headers});
  response.cookies.set(SESSION_COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});
  return response;
 }catch{return NextResponse.json({error:"Unable to revoke sessions. Sign in again and retry."},{status:503,headers})}
}
