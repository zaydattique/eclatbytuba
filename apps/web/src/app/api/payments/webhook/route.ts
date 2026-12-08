import { NextResponse } from "next/server";
export async function POST(){return NextResponse.json({error:"Only cash on delivery is supported."},{status:410});}
