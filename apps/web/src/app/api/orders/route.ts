import { NextRequest, NextResponse } from "next/server";
import { createOrder, CheckoutError,getPublicSettings,QuoteChangedError,prisma,normalizeIdempotencyKey,validateEmail,normalizePhone } from "@eclat/db";
import { rateLimit, RATE_LIMITS, clientKey } from "@eclat/config";

const headers={"Cache-Control":"no-store","X-Robots-Tag":"noindex"};
type ReceiptOrder=Awaited<ReturnType<typeof createOrder>>;
function receipt(order:ReceiptOrder){
 const address=order.shippingAddress&&typeof order.shippingAddress==="object"&&!Array.isArray(order.shippingAddress)?order.shippingAddress:{};
 return {id:order.id,orderNumber:order.orderNumber,total:Number(order.total),subtotal:Number(order.subtotal),discount:Number(order.discount),shippingCost:Number(order.shippingCost),currency:order.currency,contentIds:order.items.map(i=>i.variantId||i.productId),numItems:order.items.reduce((n,i)=>n+i.quantity,0),items:order.items.map(i=>({name:i.name,quantity:i.quantity,price:Number(i.price),total:Number(i.total)})),delivery:{city:typeof address.city==="string"?address.city:"",province:typeof address.province==="string"?address.province:""}};
}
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
    const key=normalizeIdempotencyKey(req.headers.get("idempotency-key"));
    if(body.action==="recover"){
      const email=validateEmail(body.email),phone=normalizePhone(body.phone);
      const order=await prisma.order.findFirst({where:{idempotencyKey:key,email,phone},include:{items:true,payments:true}});
      if(!order)return NextResponse.json({error:"No matching committed order found yet. Check your contact details or retry using the same attempt."},{status:404,headers});
      return NextResponse.json({order:receipt(order)},{headers});
    }
    if(typeof body.quoteToken!=="string"||!/^[a-f0-9]{64}$/.test(body.quoteToken))return NextResponse.json({error:"Confirm your current bag total before ordering."},{status:400,headers});
    let dataset:string|undefined;try{if(body.marketing?.consent===true)dataset=(await getPublicSettings()).pixels.metaPixelId}catch{}
    const order=await createOrder({email:body.email,phone:body.phone,shippingAddress:body.shippingAddress,items:body.items,paymentMethod:body.paymentMethod,idempotencyKey:key,quoteToken:body.quoteToken,discountCode:body.discountCode,marketing:body.marketing,userAgent:req.headers.get("user-agent")||undefined,dataset});
    return NextResponse.json({order:receipt(order)},{status:201,headers});
  } catch (e: unknown) {
    if(e instanceof QuoteChangedError)return NextResponse.json({error:e.message,quote:e.quote},{status:409,headers});
    if(e instanceof CheckoutError)return NextResponse.json({error:e.message},{status:e.status});
    console.error("Checkout failed",e instanceof Error?e.name:"Unknown");
    return NextResponse.json({error:"Order outcome is uncertain. Check the same attempt before retrying."},{status:503});
  }
}
