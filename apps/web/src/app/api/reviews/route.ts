import {NextRequest,NextResponse} from "next/server";
import {getProductReviews,requestReviewCode,submitVerifiedReview,sharedRateLimit,trustedClientIp} from "@eclat/db";
import {clientKey,siteConfig} from "@eclat/config";
import {requireAdminApiSecret} from "@eclat/auth";

const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
const id=(v:unknown):v is string=>typeof v==="string"&&/^[\w-]{1,180}$/.test(v);
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
export async function GET(req:NextRequest){
  try{
    const productId=req.nextUrl.searchParams.get("productId");
    if(req.nextUrl.searchParams.get("admin")==="true")return reply({error:"Use admin app reviews API"},requireAdminApiSecret(req)?410:401);
    if(!id(productId))return reply({error:"Product required"},400);
    const reviews=(await getProductReviews(productId)).map(({id,authorName,rating,title,body,imageUrl,createdAt})=>({id,authorName,rating,title,body,imageUrl,createdAt}));
    return reply({reviews,stats:{count:reviews.length,average:reviews.length?reviews.reduce((n,r)=>n+r.rating,0)/reviews.length:0}});
  }catch{return reply({error:"Unable to load reviews."},503)}
}
export async function POST(req:NextRequest){
  try{
    if(req.headers.get("origin")!==new URL(siteConfig.url).origin)return reply({error:"Invalid request."},403);
    if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Invalid request."},415);
    const ip=trustedClientIp(req.headers);
    const raw=await req.text();
    if(raw.length>8192)return reply({error:"Request too large."},413);
    let b;try{b=JSON.parse(raw)}catch{return reply({error:"Invalid request."},400)}
    if(!b||!id(b.productId))return reply({error:"Product required."},400);
    if(b.action==="request"){
      const limit=await sharedRateLimit({key:clientKey("review-code",ip),limit:5,windowMs:3600000});if(!limit.success)return reply({error:"Too many requests. Try again later."},limit.unavailable?503:429);
      if(typeof b.email!=="string"||b.email.length>254||!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(b.email.trim()))return reply({error:"Enter a valid email."},400);
      const requestId=await requestReviewCode(b.productId,b.email.trim().toLowerCase());
      return reply({requestId,message:"If this email matches an eligible delivered purchase, a verification code will be sent. Check your inbox and spam folder."},202);
    }
    if(b.action==="submit"){
      const limit=await sharedRateLimit({key:clientKey("review-submit",ip),limit:30,windowMs:3600000});if(!limit.success)return reply({error:"Too many attempts. Try again later."},limit.unavailable?503:429);
      if(!uuid(b.requestId)||typeof b.code!=="string"||!/^[a-f0-9]{12}$/i.test(b.code.trim())||typeof b.authorName!=="string"||!b.authorName.trim()||b.authorName.length>80||/[<>@\r\n]/.test(b.authorName)||!Number.isInteger(b.rating)||b.rating<1||b.rating>5||typeof b.body!=="string"||b.body.trim().length<10||b.body.length>2000)return reply({error:"Check your code, display name, rating and review (10–2000 characters)."},400);
      if(/[^\s@]+@[^\s@]+\.[^\s@]+/.test(b.body)||/(?:\+92|0092|0)[\s-]*3(?:[\s-]*\d){9}\b/.test(b.body))return reply({error:"Please remove email addresses and phone numbers from your public review."},400);
      const ok=await submitVerifiedReview({requestId:b.requestId,productId:b.productId,code:b.code.trim(),authorName:b.authorName.trim(),rating:b.rating,body:b.body.trim()});
      if(!ok)return reply({error:"Code invalid, expired, or review already submitted. Request a new code if needed."},400);
      return reply({message:"Email verified. Thank you! Your review will appear after moderation."},201);
    }
    return reply({error:"Choose email verification first."},400);
  }catch{return reply({error:"Unable to process your review. Please try again."},503)}
}
export async function PATCH(req:NextRequest){return reply({error:"Use admin app reviews API"},requireAdminApiSecret(req)?410:401)}
