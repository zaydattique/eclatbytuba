import {NextRequest,NextResponse} from "next/server";
import {prisma,normalizeCode,discountAmount,normalizeCheckoutItems,computeOrderTotals,CheckoutError,Prisma,resolveCheckoutLine,checkoutQuote} from "@eclat/db";
import {rateLimit} from "@eclat/config";
const headers={"Cache-Control":"no-store"};
export async function POST(req:NextRequest){
 if(!rateLimit({key:"quote:"+(req.headers.get("x-real-ip")||"unknown"),limit:30,windowMs:60000}).success)return NextResponse.json({error:"Try again shortly."},{status:429,headers});
 if(process.env.COD_CHECKOUT_ENABLED!=="true")return NextResponse.json({error:"Online ordering is currently paused."},{status:503,headers});
 try{
  const b=await req.json().catch(()=>null);if(!b||typeof b!=="object")throw new CheckoutError("Invalid shopping bag.");
  const items=normalizeCheckoutItems(b.items),code=normalizeCode(b.discountCode);
  const result=await prisma.$transaction(async tx=>{
   const products=await tx.product.findMany({where:{id:{in:[...new Set(items.map(i=>i.productId))]}},include:{variants:true}});
   const byId=new Map(products.map(p=>[p.id,p]));
   const lines=items.map(line=>({...line,unitMinor:resolveCheckoutLine(byId.get(line.productId),line).unitMinor}));
   const subtotal=computeOrderTotals(lines.map(l=>l.unitMinor*l.quantity)).subtotal;
   return checkoutQuote(lines,await discountAmount(tx,code,subtotal),code);
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
  return NextResponse.json(result,{headers});
 }catch(e){return NextResponse.json({error:e instanceof CheckoutError?e.message:"Unable to confirm your total right now."},{status:e instanceof CheckoutError?e.status:503,headers})}
}
