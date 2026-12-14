import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE,mayAccess,staffHome } from "@eclat/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // All state-changing admin API calls must originate from the configured admin site.
  if(pathname.startsWith("/api/")&&!["GET","HEAD","OPTIONS"].includes(req.method)){
    const origin=req.headers.get("origin");
    const expected=process.env.NEXT_PUBLIC_ADMIN_URL;
    if(!expected || origin!==new URL(expected).origin)return NextResponse.json({error:"Invalid request origin"},{status:403});
  }
  if (pathname === "/login" || pathname === "/api/auth/login" || pathname === "/api/auth/logout") {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const isApi = pathname.startsWith("/api/");

  if (!token) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const user = await verifySessionToken(token);
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if(!mayAccess(user,pathname,req.nextUrl.searchParams.get("kind"))){if(isApi)return NextResponse.json({error:"Forbidden"},{status:403});return NextResponse.redirect(new URL(staffHome(user),req.url));}
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
