import {NextResponse} from "next/server";
import {prisma} from "@eclat/db";
import {releaseRevision} from "@/lib/release-revision";
export const dynamic="force-dynamic";
export async function GET(){
  const release=releaseRevision(process.cwd());
  const headers={"Cache-Control":"no-store","X-Robots-Tag":"noindex"};
  try{await prisma.$queryRaw`SELECT 1`;return NextResponse.json({status:"ok",release},{headers});}
  catch{return NextResponse.json({status:"unavailable",release},{status:503,headers});}
}
