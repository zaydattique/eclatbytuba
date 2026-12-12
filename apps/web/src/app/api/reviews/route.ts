import { NextRequest, NextResponse } from "next/server";
import {
  getProductReviews,
  getReviewStats,
  createReview,prisma,
} from "@eclat/db";
import { rateLimit, RATE_LIMITS, clientKey } from "@eclat/config";
import { requireAdminApiSecret } from "@eclat/auth";

/** Public: product reviews + submit. Admin list/moderate → admin app. */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");
    const admin = searchParams.get("admin") === "true";

    if (admin) {
      if (!requireAdminApiSecret(req)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      return NextResponse.json(
        { error: "Use admin app reviews API" },
        { status: 410 }
      );
    }

    if (!productId) {
      return NextResponse.json({ error: "productId required" }, { status: 400 });
    }

    const [reviews, stats] = await Promise.all([
      getProductReviews(productId),
      getReviewStats(productId),
    ]);
    return NextResponse.json({ reviews: reviews.map(({id,authorName,rating,title,body,imageUrl,createdAt})=>({id,authorName,rating,title,body,imageUrl,createdAt})), stats });
  } catch (e: unknown) {
    const message = "Failed to load reviews";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rl = rateLimit({
      key: clientKey("review", ip),
      limit: RATE_LIMITS.review.limit,
      windowMs: RATE_LIMITS.review.windowMs,
    });
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many review submissions. Try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    if (!body.productId || !body.orderId || !body.authorEmail || !body.rating) {
      return NextResponse.json(
        { error: "productId, orderId, authorEmail, and rating are required" },
        { status: 400 }
      );
    }

    if(typeof body.orderId!=="string"||typeof body.authorEmail!=="string"||typeof body.productId!=="string"||!Number.isInteger(Number(body.rating))||Number(body.rating)<1||Number(body.rating)>5||([["authorName",100],["title",150],["body",2000]] as const).some(([k,n])=>body[k]!==undefined&&(typeof body[k]!=="string"||body[k].length>n)))return NextResponse.json({error:"Check your review details."},{status:400});
    const order=await prisma.order.findFirst({where:{orderNumber:body.orderId.trim().toUpperCase(),email:body.authorEmail.trim().toLowerCase(),status:"DELIVERED"},select:{id:true}});if(!order)return NextResponse.json({error:"No eligible matching order."},{status:400});
    await createReview({
      productId: body.productId,
      orderId: order.id,
      authorEmail: body.authorEmail,
      authorName: body.authorName,
      rating: Number(body.rating),
      title: body.title,
      body: body.body,

    });

    return NextResponse.json(
      {
        message: "Thank you for sharing your experience! Your review will appear after moderation.",
      },
      { status: 201 }
    );
  } catch (e: unknown) {
    const message = "Unable to submit this review. Check your order details."
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!requireAdminApiSecret(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(
    { error: "Use admin app reviews API" },
    { status: 410 }
  );
}
