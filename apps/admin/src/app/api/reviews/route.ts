import { NextRequest, NextResponse } from "next/server";
import { getAllReviews, moderateReview, prisma } from "@eclat/db";
import {requireAdminSession} from "@/lib/access";

export async function GET(req: NextRequest) {
  const user = await requireAdminSession(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const [reviews,delivery]=await Promise.all([getAllReviews(),prisma.reviewChallenge.groupBy({by:["status"],where:{createdAt:{gte:new Date(Date.now()-86400000)}},_count:{_all:true}})]);
    return NextResponse.json({ reviews,delivery:delivery.map(x=>({status:x.status,count:x._count._all})) },{headers:{"Cache-Control":"no-store"}});
  } catch (e: unknown) {
    const message = "Failed to load reviews";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const user = await requireAdminSession(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (typeof body.id!=="string" || typeof body.isApproved !== "boolean" || (!body.isApproved && (typeof body.reason!=="string" || !["Spam or duplicate","Personal information","Abusive or unrelated content"].includes(body.reason)))) {
      return NextResponse.json(
        { error: "id and isApproved (boolean) required" },
        { status: 400 }
      );
    }
    const review = await moderateReview(body.id, body.isApproved,user.id,body.isApproved?undefined:body.reason);
    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }
    return NextResponse.json({ review },{headers:{"Cache-Control":"no-store"}});
  } catch (e: unknown) {
    const message = "Failed to moderate review";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
