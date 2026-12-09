import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  SESSION_COOKIE,
} from "@eclat/auth";
import {validAdminOrigin} from "@/lib/access";
import {authenticateStaffOrOwner} from "@/lib/staff-auth";
import { rateLimit, RATE_LIMITS, clientKey } from "@eclat/config";

export async function POST(req: NextRequest) {
  if(!validAdminOrigin(req))return NextResponse.json({error:"Invalid request origin"},{status:403});
  try {
    const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const rl = rateLimit({
      key: clientKey("login", ip),
      limit: RATE_LIMITS.login.limit,
      windowMs: RATE_LIMITS.login.windowMs,
    });
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many login attempts. Try again later." },
        {
          status: 429,
          headers: rl.retryAfterMs
            ? { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) }
            : undefined,
        }
      );
    }

    let body; try {body=await req.json();} catch {return NextResponse.json({error:"Invalid request"},{status:400});}
    const { email, password } = body || {};
    if (typeof email !== "string" || typeof password !== "string" || !email || !password || email.length > 254 || password.length > 256) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      );
    }

    const user = await authenticateStaffOrOwner(email, password);
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = await createSessionToken(user);
    const res = NextResponse.json({user:{email:user.email,name:user.name}},{headers:{"Cache-Control":"no-store"}});
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * (user.role==="SUPER_ADMIN"?12:2),
    });
    return res;
  } catch (e: unknown) {
    return NextResponse.json({ error: "Login unavailable" }, { status: 503 });
  }
}
