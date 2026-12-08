type Item={name:string;sku:string|null;quantity:number;price:unknown;total:unknown};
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
  const text=[title,order.orderNumber,"Payment: cash on delivery (unpaid)",...order.items.map(i=>i.name+" | SKU "+(i.sku||"—")+" | "+i.quantity+" × "+money(i.price)+" = "+money(i.total)),...lines,"Delivery details:",...address.map(String),...contact.map(String),process.env.STORE_SUPPORT_EMAIL?"Support: "+process.env.STORE_SUPPORT_EMAIL:""].filter(Boolean).join("\n");
  const html="<div style='background:#FFF0F5;padding:20px;font-family:Arial,sans-serif;color:#2D2A2B'><div style='max-width:560px;margin:auto;background:white;border-radius:24px;padding:24px;border:1px solid #F0D6E0'><p style='color:#C45C7A;letter-spacing:2px'>ÉCLAT BY TUBA</p><h1 style='color:#A84A66;font-size:25px'>"+title+"</h1><p>Order <strong>"+esc(order.orderNumber)+"</strong></p><p>Cash on delivery · Payment pending</p><table width='100%' cellspacing='0'>"+rows+"</table>"+lines.map(l=>"<p style='margin:10px 0'>"+esc(l)+"</p>").join("")+"<hr style='border:0;border-top:1px solid #F0D6E0'><h2 style='font-size:18px'>Delivery details</h2><p>"+address.map(esc).join("<br>")+"</p><p>"+contact.map(esc).join("<br>")+"</p>"+(process.env.STORE_SUPPORT_EMAIL?"<p>Support: "+esc(process.env.STORE_SUPPORT_EMAIL)+"</p>":"")+"<p style='color:#6B5E62'>"+(merchant?"Please verify and confirm before dispatch.":"Thank you for shopping with our little beauty boutique.")+"</p></div></div>";
  return {subject,html,text};
}
export async function sendQueuedOrderEmail(order:Order,kind:string,jobId:string){
  if(!["CUSTOMER_CONFIRMATION","MERCHANT_NOTIFICATION"].includes(kind))throw new Error("Invalid email kind");
  const merchant=kind==="MERCHANT_NOTIFICATION",to=merchant?process.env.MERCHANT_ORDER_EMAIL:order.email;
  const key=process.env.RESEND_API_KEY,from=process.env.EMAIL_FROM;
  if(!key||!from||!to)throw new Error("Email configuration incomplete");
  const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"eclat/"+jobId},body:JSON.stringify({from,to,...(process.env.STORE_SUPPORT_EMAIL?{reply_to:process.env.STORE_SUPPORT_EMAIL}:{}),...buildOrderEmail(order,merchant)}),signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw new Error("Email provider HTTP "+res.status);
  const data=await res.json();if(typeof data.id!=="string")throw new Error("Missing provider message ID");return data.id as string;
}
