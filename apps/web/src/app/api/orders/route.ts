import { NextRequest, NextResponse } from "next/server";
import { createOrder, CheckoutError,getPublicSettings } from "@eclat/db";
import { rateLimit, RATE_LIMITS, clientKey } from "@eclat/config";

/**
 * Public checkout only.
 * Admin order list/update live on admin app (session-protected).
 */
export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const rl = rateLimit({
      key: clientKey("checkout", ip),
      limit: RATE_LIMITS.checkout.limit,
      windowMs: RATE_LIMITS.checkout.windowMs,
    });
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many checkout attempts. Please try again later." },
        {
          status: 429,
          headers: rl.retryAfterMs
            ? { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) }
            : undefined,
        }
      );
    }

    let body;
    try {body=await req.json();}catch{return NextResponse.json({error:"Invalid request."},{status:400});}
    if(!body||typeof body!=="object")return NextResponse.json({error:"Invalid request."},{status:400});
    let dataset:string|undefined;try{if(body.marketing?.consent===true)dataset=(await getPublicSettings()).pixels.metaPixelId}catch{}
    const order=await createOrder({email:body.email,phone:body.phone,shippingAddress:body.shippingAddress,items:body.items,paymentMethod:body.paymentMethod,idempotencyKey:req.headers.get("idempotency-key"),discountCode:body.discountCode,marketing:body.marketing,userAgent:req.headers.get("user-agent")||undefined,dataset});
    return NextResponse.json({order:{id:order.id,orderNumber:order.orderNumber,total:Number(order.total),subtotal:Number(order.subtotal),discount:Number(order.discount),shippingCost:Number(order.shippingCost),currency:order.currency,contentIds:order.items.map(i=>i.variantId||i.productId),numItems:order.items.reduce((n,i)=>n+i.quantity,0)}},{status:201,headers:{"Cache-Control":"no-store"}});
  } catch (e: unknown) {
    if(e instanceof CheckoutError)return NextResponse.json({error:e.message},{status:e.status});
    console.error("Checkout failed",e instanceof Error?e.name:"Unknown");
    return NextResponse.json({error:"Unable to place order. Please retry."},{status:503});
  }
}
