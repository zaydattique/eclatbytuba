import {spawn} from "node:child_process";
import {resolve} from "node:path";
type Item={product?:{slug:string};name:string;sku:string|null;quantity:number;price:unknown;total:unknown};
type Order={orderNumber:string;email:string;phone:string|null;shippingAddress:unknown;items:Item[];subtotal:unknown;shippingCost:unknown;total:unknown;discount:unknown};
const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const money=(v:unknown)=>"PKR "+Number(v).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2});
export function buildOrderEmail(order:Order,merchant:boolean){
  const a=(order.shippingAddress||{}) as Record<string,unknown>;
  const address=[a.fullName,a.line1,a.area,a.city,a.province,a.postalCode,"Pakistan",a.landmark,a.instructions].filter(Boolean);
  const contact=[order.email,order.phone,a.alternatePhone].filter(Boolean);
  const subject=(merchant?"New COD order ":"We received your order ")+order.orderNumber;
  const title=merchant?"A new beauty parcel to pack":"Your little beauty parcel";
  const rows=order.items.map(i=>"<tr><td style='padding:12px 4px;border-bottom:1px solid #F0D6E0'>"+esc(i.name)+(i.sku?"<br><small>SKU: "+esc(i.sku)+"</small>":"")+"<br>"+i.quantity+" × "+money(i.price)+"</td><td style='text-align:right'>"+money(i.total)+"</td></tr>").join("");
  const details=[["Subtotal",order.subtotal],["Delivery",order.shippingCost],["Discount",order.discount],["COD amount due",order.total]];
  const lines=details.map(([k,v])=>k+": "+money(v));
  const text=[title,order.orderNumber,"Payment: cash on delivery (unpaid)",...order.items.map(i=>i.name+" | SKU "+(i.sku||"—")+" | "+i.quantity+" × "+money(i.price)+" = "+money(i.total)),...lines,"Delivery details:",...address.map(String),...contact.map(String),"Track your order: https://eclatbytuba.store/track","WhatsApp support: +92 328 4824079",process.env.STORE_SUPPORT_EMAIL?"Support: "+process.env.STORE_SUPPORT_EMAIL:""].filter(Boolean).join("\n");
  const supportUrl="https://wa.me/923284824079?text="+encodeURIComponent("Hi Éclat by Tuba! I need help with order "+order.orderNumber);
  const html="<div style='background:#FFF0F5;padding:20px;font-family:Arial,sans-serif;color:#2D2A2B'><div style='max-width:560px;margin:auto;background:white;border-radius:24px;padding:24px;border:1px solid #F0D6E0'><div style='text-align:center;border:1px solid #EAD2DA;border-radius:16px;padding:20px;background:#FFF4F6;color:#792845;font-size:22px;letter-spacing:4px'>ÉCLAT<br><span style='font-size:12px;letter-spacing:3px'>BY TUBA</span></div><p style='color:#650D30;letter-spacing:2px'>ÉCLAT BY TUBA</p><h1 style='color:#A84A66;font-size:25px'>"+title+"</h1><p>Order <strong>"+esc(order.orderNumber)+"</strong></p><p>Cash on delivery · Payment pending</p><table width='100%' cellspacing='0'>"+rows+"</table>"+lines.map(l=>"<p style='margin:10px 0'>"+esc(l)+"</p>").join("")+"<hr style='border:0;border-top:1px solid #F0D6E0'><h2 style='font-size:18px'>Delivery details</h2><p>"+address.map(esc).join("<br>")+"</p><p>"+contact.map(esc).join("<br>")+"</p>"+(process.env.STORE_SUPPORT_EMAIL?"<p>Support: "+esc(process.env.STORE_SUPPORT_EMAIL)+"</p>":"")+"<p><a href='https://eclatbytuba.store/track'>Track your order</a></p><p><a style='color:#792845;font-weight:bold' href='"+esc(supportUrl)+"'>WhatsApp support: +92 328 4824079</a></p><p style='color:#6B5E62'>"+(merchant?"Please verify and confirm before dispatch.":"Thank you for shopping with Éclat by Tuba.")+"</p></div></div>";
  return {subject,html,text};
}
export function buildStatusEmail(order:Order,kind:string){const labels:Record<string,string>={ORDER_CONFIRMED:"Your order is confirmed",ORDER_SHIPPED:"Your beauty parcel has shipped",ORDER_DELIVERED:"Your parcel has been delivered",ORDER_CANCELLED:"Your order has been cancelled",ORDER_REFUNDED:"Your refund has been recorded"};const title=labels[kind];if(!title)throw Error("SMTP_REJECTED");const reviewLinks=kind==="ORDER_DELIVERED"?[...new Map(order.items.filter(i=>i.product?.slug).map(i=>[i.product!.slug,i.name])).entries()].map(([slug,name])=>({name,url:"https://eclatbytuba.store/products/"+encodeURIComponent(slug)+"#reviews"})):[];const text=[title,order.orderNumber,"Track your order: https://eclatbytuba.store/track","WhatsApp: +92 328 4824079",...(reviewLinks.length?["Share an honest review using your order email:",...reviewLinks.map(r=>r.name+": "+r.url)]:[])].join("\n");return {subject:title+" · "+order.orderNumber,text,html:"<div style='font-family:Arial,sans-serif;background:#FFF0F5;padding:24px'><div style='max-width:520px;background:white;padding:24px;margin:auto;border-radius:20px'><p style='color:#792845;letter-spacing:3px'>ÉCLAT BY TUBA</p><h1 style='color:#792845'>"+esc(title)+"</h1><p>Order "+esc(order.orderNumber)+"</p><p><a href='https://eclatbytuba.store/track'>Track your parcel</a></p><p><a href='https://wa.me/923284824079'>WhatsApp support</a></p>"+(reviewLinks.length?"<h2>Share your beauty experience</h2><p>Use your order email to verify your review.</p>"+reviewLinks.map(r=>"<p><a href='"+esc(r.url)+"'>Review "+esc(r.name)+"</a></p>").join(""):"")+"</div></div>"}}
export function smtpConfigured(){
 return Boolean(process.env.SMTP_USER&&process.env.SMTP_PASSWORD&&process.env.MERCHANT_ORDER_EMAIL&&process.env.EMAIL_FROM);
}
export async function sendQueuedOrderEmail(order:Order,kind:string,jobId:string):Promise<string>{
 if(!["CUSTOMER_CONFIRMATION","MERCHANT_NOTIFICATION","ORDER_CONFIRMED","ORDER_SHIPPED","ORDER_DELIVERED","ORDER_CANCELLED","ORDER_REFUNDED"].includes(kind)||!smtpConfigured())throw new Error("SMTP_REJECTED");
 const merchant=kind==="MERCHANT_NOTIFICATION",to=merchant?process.env.MERCHANT_ORDER_EMAIL:order.email;
 if(!to)throw new Error("SMTP_REJECTED");
 return sendMessage({to,jobId,...(kind.startsWith("ORDER_")?buildStatusEmail(order,kind):buildOrderEmail(order,merchant))});
}
export async function sendReviewVerificationEmail(to:string,code:string,jobId:string){
 if(!smtpConfigured()||!/^[A-F0-9]{12}$/.test(code))throw Error("SMTP_REJECTED");
 return sendMessage({to,jobId,subject:"Your Éclat review verification code",text:"Your review verification code is "+code+". Enter it on the product page within 15 minutes. If you did not request it, ignore this email.",html:"<div style=\"background:#FFF4F6;padding:24px;font-family:Arial,sans-serif\"><div style=\"max-width:480px;background:white;margin:auto;padding:24px;border-radius:20px\"><p style=\"color:#792845;letter-spacing:3px\">ÉCLAT BY TUBA</p><h2>Share your beauty experience</h2><p>Enter this code on the product page:</p><p style=\"font-size:26px;font-weight:bold;letter-spacing:2px;color:#792845\">"+esc(code)+"</p><p>Expires in 15 minutes. If you did not request a code, ignore this email.</p></div></div>"});
}
function sendMessage(message:{to:string;jobId:string;subject:string;text:string;html:string}):Promise<string>{
 const payload=JSON.stringify(message);
 return new Promise((resolveResult,reject)=>{
   const child=spawn("/usr/bin/python3",[resolve(__dirname,"smtp.py")],{stdio:["pipe","pipe","ignore"],timeout:50000});
   let output="";
   child.stdout.on("data",chunk=>{if(output.length<1024)output+=String(chunk)});
   child.stdin.on("error",()=>{});
   let spawned=false;child.on("spawn",()=>{spawned=true});
   child.on("error",()=>reject(new Error(spawned?"SMTP_UNKNOWN":"SMTP_RETRY")));
   child.on("close",code=>{
     const v=output.trim();
     if(code===0&&/^<eclat\.[A-Za-z0-9_-]+@[A-Za-z0-9.-]+>$/.test(v))resolveResult(v);
     else reject(new Error(["SMTP_RETRY","SMTP_REJECTED","SMTP_UNKNOWN"].includes(v)?v:"SMTP_UNKNOWN"));
   });
   child.stdin.end(payload);
 });
}
