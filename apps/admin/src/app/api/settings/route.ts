import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSettings,
  updateSettings,getPublicSettings,prisma,
} from "@eclat/db";
import {requireAdminSession} from "@/lib/access";

export async function GET(req: NextRequest) {
  const user = await requireAdminSession(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [settings,publicSettings,jobs]=await Promise.all([getAdminSettings(),getPublicSettings(),prisma.marketingJob.groupBy({by:["status"],_count:{_all:true}})]);
  return NextResponse.json({...settings,diagnostics:{metaConfigured:!!publicSettings.pixels.metaPixelId,gaConfigured:!!publicSettings.pixels.gaId,purchaseJobs:jobs.map(j=>({status:j.status,count:j._count._all}))}}, {headers:{"Cache-Control":"no-store"}});
}

export async function PUT(req: NextRequest) {
  const user = await requireAdminSession(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const updated = await updateSettings(body,user.id);
    return NextResponse.json(updated);
  } catch (e: unknown) {
    const message = e instanceof Error && e.message.startsWith("Invalid settings") ? e.message : "Failed to update settings";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
