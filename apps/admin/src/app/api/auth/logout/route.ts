import { NextRequest,NextResponse } from "next/server";
import { SESSION_COOKIE } from "@eclat/auth";

import {validAdminOrigin,requireAdminSession} from "@/lib/access";
export async function POST(req:NextRequest) {
  if(!validAdminOrigin(req))return NextResponse.json({error:"Invalid request origin"},{status:403});
  if(!await requireAdminSession(req))return NextResponse.json({error:"Unauthorized"},{status:401});
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
