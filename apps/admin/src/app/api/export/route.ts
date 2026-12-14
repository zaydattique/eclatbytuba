import {NextRequest,NextResponse} from "next/server";
import {prisma,Prisma,OrderStatus,PaymentStatus} from "@eclat/db";
import {requireAdminSession} from "@/lib/access";
const cell=(value:unknown)=>{let s=String(value??"");if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
const headers={"Cache-Control":"no-store"};
const size=500;
function date(value:string|null){
 if(!value)return undefined;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error("Invalid date");
 const d=new Date(value+"T00:00:00+05:00");
 if(!Number.isFinite(d.getTime())||new Date(d.getTime()+5*3600000).toISOString().slice(0,10)!==value)throw Error("Invalid date");
 return d;
}
export async function GET(req:NextRequest){
 const actor=await requireAdminSession(req);if(!actor)return NextResponse.json({error:"Unauthorized"},{status:401,headers});
 const q=req.nextUrl.searchParams,kind=q.get("kind"),meta=q.get("meta")==="1",rawPage=q.get("page")||"1",page=Number(rawPage);
 if(kind!=="products"&&kind!=="orders"||!/^\d{1,8}$/.test(rawPage)||page<1)return NextResponse.json({error:"Invalid export request"},{status:400,headers});
 let from:Date|undefined,to:Date|undefined,status:OrderStatus|undefined,payment:PaymentStatus|undefined;
 try{
  from=date(q.get("from"));const end=date(q.get("to"));to=end?new Date(end.getTime()+86400000):undefined;
  if(from&&to&&from>=to)throw Error();
  const a=q.get("status"),p=q.get("payment");
  if(a&&!Object.values(OrderStatus).some(v=>v===a)||p&&!Object.values(PaymentStatus).some(v=>v===p))throw Error();
  status=a?a as OrderStatus:undefined;payment=p?p as PaymentStatus:undefined;
 }catch{return NextResponse.json({error:"Invalid export filter."},{status:400,headers})}
 try{
  const where:Prisma.OrderWhereInput={...(status?{status}:{}),...(payment?{paymentStatus:payment}:{}),...(from||to?{createdAt:{...(from?{gte:from}:{}),...(to?{lt:to}:{})}}:{})};
  const result=await prisma.$transaction(async tx=>{
   const count=kind==="products"?await tx.product.count():await tx.order.count({where});
   const pages=Math.max(1,Math.ceil(count/size));
   const summary={kind,totalRecords:count,pageSize:size,pages,unit:kind==="products"?"products (all variants included)":"orders",from:q.get("from")||null,to:q.get("to")||null,status:status||null,payment:payment||null};
   if(meta)return {summary,rows:[] as unknown[][]};
   if(page>pages)return {summary,rows:null};
   let rows:unknown[][];
   if(kind==="products"){
    const p=await tx.product.findMany({orderBy:[{slug:"asc"},{id:"asc"}],skip:(page-1)*size,take:size,include:{variants:true,category:true}});
    rows=[["slug","name","category","sku","shade","price_pkr","available","active"],...p.flatMap(p=>p.variants.length?p.variants.map(v=>[p.slug,p.name,p.category?.name,v.sku,v.name,v.price??p.price,v.inventory,v.isActive&&p.isActive]):[[p.slug,p.name,p.category?.name,p.sku,"",p.price,p.inventory,p.isActive]])];
   }else{
    const o=await tx.order.findMany({where,orderBy:[{createdAt:"desc"},{id:"desc"}],skip:(page-1)*size,take:size,select:{orderNumber:true,createdAt:true,status:true,paymentStatus:true,subtotal:true,shippingCost:true,total:true,discount:true}});
    rows=[["order_number","created_at","created_at_pkt","status","payment_status","subtotal_pkr","shipping_pkr","discount_pkr","total_pkr"],...o.map(o=>[o.orderNumber,o.createdAt.toISOString(),new Date(o.createdAt.getTime()+5*3600000).toISOString().replace("Z","+05:00"),o.status,o.paymentStatus,o.subtotal,o.shippingCost,o.discount,o.total])];
   }
   await tx.adminAudit.create({data:{actor:actor.id,action:"CSV_EXPORT",target:kind,detail:{page,pages,totalRecords:count,rows:rows.length-1,from:summary.from,to:summary.to,status:summary.status,payment:summary.payment}}});
   return {summary,rows};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
  if(meta)return NextResponse.json(result.summary,{headers});
  if(!result.rows)return NextResponse.json({error:"Page is outside the current export range."},{status:400,headers});
  return new Response(result.rows.map(r=>r.map(cell).join(",")).join("\r\n"),{headers:{...headers,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="eclat-'+kind+'-page-'+page+'-of-'+result.summary.pages+'.csv"',"X-Export-Total":String(result.summary.totalRecords),"X-Export-Pages":String(result.summary.pages),"X-Export-Page":String(page),"X-Export-Rows":String(result.rows.length-1)}});
 }catch{return NextResponse.json({error:"Export temporarily unavailable."},{status:503,headers})}
}
