import {NextRequest,NextResponse} from "next/server";
import {requireAdminSession} from "@/lib/access";
import {getContentRevision,publishContentRevision,ContentConflict,Prisma} from "@eclat/db";
const headers={"Cache-Control":"no-store"};
export async function GET(req:NextRequest){if(!await requireAdminSession(req))return NextResponse.json({error:"Unauthorized"},{status:401,headers});return NextResponse.json(await getContentRevision(),{headers})}
export async function PUT(req:NextRequest){
 const actor=await requireAdminSession(req);if(actor?.role!=="SUPER_ADMIN")return NextResponse.json({error:"Unauthorized"},{status:401,headers});
 try{const body=await req.json();if(!body||typeof body!=="object")throw Error("Invalid content");return NextResponse.json(await publishContentRevision(body.content,body.version,actor.id,body.undo===true),{headers})}
 catch(e){const stale=e instanceof ContentConflict||e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2034";return NextResponse.json({error:stale?"Published revision changed. Reload and review your draft.":"Check content lengths and image selection."},{status:stale?409:400,headers})}
}
