import {authenticateAdmin,type SessionUser} from "@eclat/auth";
import {sharedRateLimit,trustedClientIp} from "@eclat/db";
export async function verifyOwnerStepup(actor:SessionUser,password:unknown,headers:{get(name:string):string|null}){
 if(actor.role!=="SUPER_ADMIN")return {ok:false,status:403};
 const limit=await sharedRateLimit({key:"owner-stepup:"+actor.id+":"+trustedClientIp(headers),limit:5,windowMs:900000});
 if(!limit.success)return {ok:false,status:limit.unavailable?503:429};
 if(typeof password!=="string"||password.length>256||!await authenticateAdmin(actor.email,password))return {ok:false,status:403};
 return {ok:true,status:200};
}
