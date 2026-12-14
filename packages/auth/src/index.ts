import { SignJWT, jwtVerify } from "jose";
type SessionRequest = { cookies: { get(name: string): {value: string} | undefined } };
type HeaderRequest = { headers: { get(name: string): string | null } };

/**
 * Auth — JWT sessions for admin.
 * Production: AUTH_SECRET / NEXTAUTH_SECRET required (no fallback).
 * Production: ADMIN_EMAIL + ADMIN_PASSWORD required (no demo defaults).
 */

function getSecretKey(): Uint8Array {
  const raw = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "";
  if (!raw || (process.env.NODE_ENV === "production" && raw.length < 32)) {
    throw new Error(
      "AUTH_SECRET (or NEXTAUTH_SECRET) is required in production"
    );
  }
  return new TextEncoder().encode(raw);
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "SUPER_ADMIN" | "CUSTOMER";
  scope?: "CATALOG"|"FULFILMENT"|"ANALYTICS";
  sessionVersion?:number;
};

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,scope:user.scope,sessionVersion:user.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("eclat-admin").setAudience("eclat-admin").setExpirationTime(user.role==="SUPER_ADMIN"?"12h":"2h")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"], issuer: "eclat-admin", audience: "eclat-admin" });
    const owner=payload.email===process.env.ADMIN_EMAIL?.trim().toLowerCase()&&payload.role==="SUPER_ADMIN"&&payload.id==="admin-1"&&Number.isSafeInteger(payload.sessionVersion)&&Number(payload.sessionVersion)>=0;
    const staff=payload.role==="ADMIN"&&typeof payload.id==="string"&&payload.id!=="admin-1"&&typeof payload.email==="string"&&["CATALOG","FULFILMENT","ANALYTICS"].includes(String(payload.scope))&&Number.isInteger(payload.sessionVersion);
    if(!owner&&!staff)return null;
    return {
      id: payload.id as string,
      email: payload.email as string,
      name: payload.name as string,
      role: payload.role as SessionUser["role"],scope:payload.scope as SessionUser["scope"],sessionVersion:payload.sessionVersion as number,
    };
  } catch {
    return null;
  }
}

/** Owner bootstrap account: salted PBKDF2 hash, no plaintext or demo credentials. */
export async function authenticateAdmin(email: string, password: string): Promise<SessionUser | null> {
  const expected = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const encoded = process.env.ADMIN_PASSWORD_HASH || "";
  const match = /^pbkdf2-sha256\$600000\$([0-9a-f]{32})\$([0-9a-f]{64})$/.exec(encoded);
  if (!expected || !match || typeof email !== "string" || typeof password !== "string" || password.length > 256 || email.length > 254) return null;
  const salt = Uint8Array.from(match[1].match(/../g)!, x => parseInt(x, 16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const result = new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt},key,256));
  const actual = Array.from(result, x => x.toString(16).padStart(2,"0")).join("");
  let mismatch=0; for(let i=0;i<64;i++)mismatch |= actual.charCodeAt(i)^match[2].charCodeAt(i);
  if(mismatch || email.trim().toLowerCase() !== expected)return null;
  return {id:"admin-1",email:expected,name:"Store owner",role:"SUPER_ADMIN",sessionVersion:0};
}

export const SESSION_COOKIE = "eclat_session";

/** Require admin session from request cookies (admin app same-origin) */
export async function requireAdminSession(
  req: SessionRequest
): Promise<SessionUser | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const user = await verifySessionToken(token);
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return null;
  }
  return user;
}

/**
 * Optional cross-app secret for web routes during dual-origin deploy.
 * Prefer admin-app API routes; use this only as defense-in-depth on web.
 */
export function requireAdminApiSecret(req: HeaderRequest): boolean {
  const secret = process.env.ADMIN_API_SECRET;
  if (!secret) return false;
  const header = req.headers.get("x-eclat-admin-secret");
  return Boolean(header && header === secret);
}

export function mayAccess(user:SessionUser,path:string,exportKind?:string|null){if(user.role==="SUPER_ADMIN")return true;if(user.role!=="ADMIN")return false;if(path==="/api/auth/logout")return true;if(path==="/api/export")return user.scope==="CATALOG"&&exportKind==="products"||user.scope==="FULFILMENT"&&exportKind==="orders";const p=path.replace(/^\/api(?=\/)/,"");const allowed=user.scope==="CATALOG"?["/products","/categories","/media","/upload","/inventory"]:user.scope==="FULFILMENT"?["/orders","/customers","/returns","/email-retry"]:user.scope==="ANALYTICS"?["/analytics"]:[];return allowed.some(a=>p===a||p.startsWith(a+"/"));}
export function staffHome(user:SessionUser){return user.scope==="CATALOG"?"/products":user.scope==="FULFILMENT"?"/orders":user.scope==="ANALYTICS"?"/analytics":"/"}
