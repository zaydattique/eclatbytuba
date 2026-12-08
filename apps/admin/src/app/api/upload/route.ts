import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import {randomUUID} from "node:crypto";
import { validateImageFile } from "@eclat/ui";
import { requireAdminSession } from "@eclat/auth";
import { rateLimit, RATE_LIMITS, clientKey } from "@eclat/config";

/**
 * Admin image upload (session required).
 * Phase 10 will swap local disk for object storage (R2/S3).
 */
export async function POST(req: NextRequest) {
  const user = await requireAdminSession(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const rl = rateLimit({
    key: clientKey("upload", ip, user.id),
    limit: RATE_LIMITS.upload.limit,
    windowMs: RATE_LIMITS.upload.windowMs,
  });
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many uploads. Try again later." },
      {
        status: 429,
        headers: rl.retryAfterMs
          ? { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) }
          : undefined,
      }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const validationError = validateImageFile({
      type: file.type,
      size: file.size,
    });
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const png=buffer.length>24&&buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const jpeg=buffer.length>4&&buffer[0]===255&&buffer[1]===216&&buffer[2]===255;
    const webp=buffer.length>12&&buffer.toString("ascii",0,4)==="RIFF"&&buffer.toString("ascii",8,12)==="WEBP";
    const ext=png?"png":jpeg?"jpg":webp?"webp":null;
    if(!ext)return NextResponse.json({error:"Only PNG, JPEG and WebP uploads are allowed."},{status:400});
    const media=process.env.ECLAT_MEDIA_DIR;
    if(!media||!path.isAbsolute(media))return NextResponse.json({error:"Persistent media storage unavailable"},{status:503});
    const filename=randomUUID()+"."+ext;
    const uploadDir=path.join(media,"uploads");
    await mkdir(uploadDir,{recursive:true});
    await writeFile(path.join(uploadDir,filename),buffer,{flag:"wx",mode:0o644});
    const webBase=process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/,"");
    return NextResponse.json({url:webBase+"/media/uploads/"+filename,filename});
  } catch (e: unknown) {
    const message = "Upload failed";
    console.error("Upload error:", e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
