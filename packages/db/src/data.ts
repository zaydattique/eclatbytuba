import {normalizeCode,discountAmount} from "./discounts";
import {purchaseMarketing} from "./marketing";
import { Prisma, OrderStatus } from "@prisma/client";
import { CheckoutError, normalizeCheckoutItems, normalizeIdempotencyKey, normalizePhone, normalizeAddress, validateEmail, checkoutFingerprint, computeLineTotal, computeOrderTotals, generateOrderNumber, resolveCheckoutLine, checkoutQuote, QuoteChangedError } from "./checkout";

export async function createOrder(input:{email:unknown;phone:unknown;shippingAddress:unknown;items:unknown;paymentMethod:unknown;idempotencyKey:unknown;marketing?:unknown;userAgent?:string;dataset?:string;discountCode?:unknown;quoteToken?:unknown}){
  const {prisma}=await import("./index");
  if(input.paymentMethod!=="cod")throw new CheckoutError("Cash on delivery is the only available payment method.");
  const email=validateEmail(input.email),phone=normalizePhone(input.phone),address=normalizeAddress(input.shippingAddress),items=normalizeCheckoutItems(input.items),idempotencyKey=normalizeIdempotencyKey(input.idempotencyKey);
  const code=normalizeCode(input.discountCode);
  const requestHash=checkoutFingerprint({email,phone,address,items,...(code?{code}:{})}),include={items:true,payments:true} as const;
  const replay=async()=>{const existing=await prisma.order.findUnique({where:{idempotencyKey},include});if(existing&&existing.requestHash!==requestHash)throw new CheckoutError("Checkout request already used.",409);return existing;};
  const previous=await replay();if(previous)return previous;
  if(process.env.COD_CHECKOUT_ENABLED!=="true")throw new CheckoutError("Please contact us on WhatsApp for help with your order.",503);
  for(let attempt=0;attempt<4;attempt++){
    try{
      return await prisma.$transaction(async tx=>{
        const rows:Prisma.OrderItemUncheckedCreateWithoutOrderInput[]=[],totals:number[]=[];
        const products=await tx.product.findMany({where:{id:{in:[...new Set(items.map(l=>l.productId))]}},include:{variants:true}});
        const byId=new Map(products.map(p=>[p.id,p]));
        const resolved=items.map(line=>({line,...resolveCheckoutLine(byId.get(line.productId),line)}));
        const before=computeOrderTotals(resolved.map(l=>l.total)),quotedDiscount=await discountAmount(tx,code,before.subtotal);
        const quote=checkoutQuote(resolved.map(({line,unitMinor})=>({...line,unitMinor})),quotedDiscount,code);
        if(input.quoteToken!==undefined&&input.quoteToken!==quote.quoteToken)throw new QuoteChangedError(quote);
        for(const {line,p,v,price,total} of resolved){
          const reserved=v?await tx.productVariant.updateMany({where:{id:v.id,productId:p.id,isActive:true,inventory:{gte:line.quantity}},data:{inventory:{decrement:line.quantity}}}):await tx.product.updateMany({where:{id:p.id,isActive:true,trackInventory:true,inventory:{gte:line.quantity}},data:{inventory:{decrement:line.quantity}}});
          if(reserved.count!==1)throw new CheckoutError("An item in your bag has insufficient stock.",409);
          const name=p.slug==="4-rhode-lip-peptide"?"Rhode Lip Peptide Set of 4":p.name.replace(/\s*\(100% Original\)\s*Imported/gi,"").replace(/\b100%\s+original\b/gi,"").trim();
          totals.push(total);rows.push({productId:p.id,variantId:v?.id,name:v?name+" / "+v.name:name,sku:v?.sku??p.sku,price,quantity:line.quantity,total:new Prisma.Decimal(total).div(100),imageUrl:v?v.imageUrl:p.images[0]});
        }
        const t=computeOrderTotals(totals),discount=await discountAmount(tx,code,t.subtotal,true);if(discount!==quotedDiscount)throw new QuoteChangedError(checkoutQuote(resolved.map(({line,unitMinor})=>({...line,unitMinor})),discount,code));const amount=new Prisma.Decimal(t.total-discount).div(100);
        return tx.order.create({data:{orderNumber:generateOrderNumber(),idempotencyKey,requestHash,email,phone,shippingAddress:address,currency:"PKR",subtotal:new Prisma.Decimal(t.subtotal).div(100),shippingCost:new Prisma.Decimal(t.shippingCost).div(100),total:amount,discount:new Prisma.Decimal(discount).div(100),discountCode:code,items:{create:rows},payments:{create:{amount,method:"cod",currency:"PKR"}},emailJobs:{create:[{kind:"CUSTOMER_CONFIRMATION"},{kind:"MERCHANT_NOTIFICATION"}]},...purchaseMarketing(input.marketing,input.userAgent,input.dataset)},include});
      },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    }catch(e){
      if(e instanceof Prisma.PrismaClientKnownRequestError&&["P2002","P2034"].includes(e.code)){
        const existing=await replay();if(existing)return existing;
        if(attempt===3)throw new CheckoutError("Checkout is busy. Retry this same checkout attempt.",503);
        await new Promise(resolve=>setTimeout(resolve,15*(2**attempt)+Math.floor(Math.random()*15)));
        continue;
      }
      // A contender may observe depleted stock or a changed quote after this same key committed.
      // Recover the committed immutable receipt before surfacing a domain error.
      if(e instanceof CheckoutError){const existing=await replay();if(existing)return existing;}
      throw e;
    }
  }
  throw new CheckoutError("Please retry checkout.",503);
}
function composeNotes(
  notes?: string | null,
  trackingNumber?: string | null
): string | null {
  const parts: string[] = [];
  if (trackingNumber) parts.push(`TRACKING:${trackingNumber}`);
  if (notes) parts.push(notes);
  return parts.length ? parts.join("\n") : null;
}

function parseNotesField(raw?: string | null): {
  notes: string | null;
  trackingNumber: string | null;
} {
  if (!raw) return { notes: null, trackingNumber: null };
  const lines = raw.split("\n");
  let trackingNumber: string | null = null;
  const rest: string[] = [];
  for (const line of lines) {
    if (line.startsWith("TRACKING:")) trackingNumber = line.slice(9).trim();
    else rest.push(line);
  }
  return { notes: rest.join("\n").trim() || null, trackingNumber };
}

export async function getCategories() {
  const { prisma } = await import("./index");
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getProducts(opts?: {
  categorySlug?: string;
  featured?: boolean;
  activeOnly?: boolean;
}) {
  const activeOnly = opts?.activeOnly !== false;
  const { prisma } = await import("./index");
  return prisma.product.findMany({
    where: {
      ...(activeOnly ? { isActive: true } : {}),
      ...(opts?.featured ? { isFeatured: true } : {}),
      ...(opts?.categorySlug ? { category: { slug: opts.categorySlug } } : {}),
    },
    include: { category: true, variants: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getProductBySlug(slug: string) {
  const { prisma } = await import("./index");
  return prisma.product.findUnique({
    where: { slug },
    include: { category: true, variants: true },
  });
}

export async function getProductById(id: string) {
  const { prisma } = await import("./index");
  return prisma.product.findUnique({
    where: { id },
    include: { category: true, variants: true },
  });
}

export async function createProduct(data: {
  name: string;
  slug: string;
  description?: string;
  price: number;
  compareAtPrice?: number | null;
  inventory?: number;
  categoryId?: string;
  isActive?: boolean;
  isFeatured?: boolean;
  tags?: string[];
  images?: string[];
}) {
  const { prisma } = await import("./index");
  return prisma.product.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description,
      price: data.price,
      compareAtPrice: data.compareAtPrice,
      inventory: data.inventory ?? 0,
      categoryId: data.categoryId,
      isActive: data.isActive ?? true,
      isFeatured: data.isFeatured ?? false,
      tags: data.tags ?? [],
      images: data.images ?? [],
    },
    include: { category: true, variants: true },
  });
}

export async function updateProduct(
  id: string,
  data: {
    name?: string;
    slug?: string;
    description?: string;
    price?: number;
    compareAtPrice?: number | null;
    inventory?: number;
    categoryId?: string | null;
    isActive?: boolean;
    isFeatured?: boolean;
    tags?: string[];
    images?: string[];
  }
) {
  const { prisma } = await import("./index");
  return prisma.product.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.slug !== undefined ? { slug: data.slug } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.price !== undefined ? { price: data.price } : {}),
      ...(data.compareAtPrice !== undefined
        ? { compareAtPrice: data.compareAtPrice }
        : {}),
      ...(data.inventory !== undefined ? { inventory: data.inventory } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
      ...(data.tags !== undefined ? { tags: data.tags } : {}),
      ...(data.images !== undefined ? { images: data.images } : {}),
    },
    include: { category: true, variants: true },
  });
}

export async function getAllProductImages(): Promise<
  { url: string; productId: string; productName: string }[]
> {
  const products = await getProducts({ activeOnly: false });
  const out: { url: string; productId: string; productName: string }[] = [];
  for (const p of products) {
    for (const url of p.images || []) {
      if (url) out.push({ url, productId: p.id, productName: p.name });
    }
  }
  return out;
}

export async function getOrders() {
  const { prisma } = await import("./index");
  const orders = await prisma.order.findMany({
    include: { items: true, payments: true },
    orderBy: { createdAt: "desc" },
  });
  return orders.map((o) => {
    const parsed = parseNotesField(o.notes);
    return { ...o, notes: parsed.notes, trackingNumber: parsed.trackingNumber };
  });
}

export async function getOrderById(id: string) {
  const { prisma } = await import("./index");
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, payments: true },
  });
  if (!order) return null;
  const parsed = parseNotesField(order.notes);
  return { ...order, notes: parsed.notes, trackingNumber: parsed.trackingNumber };
}

const orderTransitions: Record<string, string[]> = {
  PENDING:["CONFIRMED","CANCELLED"], CONFIRMED:["PROCESSING","CANCELLED"],
  PROCESSING:["SHIPPED","CANCELLED"], SHIPPED:["DELIVERED"], DELIVERED:[], CANCELLED:[], REFUNDED:[]
};
export async function updateOrderStatus(id:string,status:string,opts?:{notes?:string|null;trackingNumber?:string|null;markCollected?:boolean;settlementReference?:unknown;actorId?:string}){
  if(typeof status!=="string"||!Object.hasOwn(orderTransitions,status))throw new CheckoutError("Invalid order status.");
  if(opts?.notes!=null&&(typeof opts.notes!=="string"||opts.notes.length>2000||opts.notes.split("\n").some(l=>l.startsWith("TRACKING:"))))throw new CheckoutError("Invalid notes.");
  if(opts?.trackingNumber!=null&&(typeof opts.trackingNumber!=="string"||!/^[A-Za-z0-9 -]{0,80}$/.test(opts.trackingNumber)))throw new CheckoutError("Invalid tracking number.");
  const {prisma}=await import("./index");
  for(let attempt=0;attempt<3;attempt++){
    try{
      return await prisma.$transaction(async tx=>{
        const old=await tx.order.findUnique({where:{id},include:{items:true,payments:true}});
        if(!old)return null;
        if(old.status!==status&&!orderTransitions[old.status].includes(status))throw new CheckoutError("This order transition is not allowed.",409);
        const parsed=parseNotesField(old.notes),tracking=opts?.trackingNumber?.trim()||parsed.trackingNumber;
        const notes=composeNotes(opts?.notes!==undefined?opts.notes:parsed.notes,tracking);
        if(["SHIPPED","DELIVERED"].includes(status)&&!tracking?.trim())throw new CheckoutError("Enter the courier tracking number.");
        const collecting=opts?.markCollected===true&&old.paymentStatus!=="PAID";
        if(collecting&&(status!=="DELIVERED"||old.paymentStatus!=="PENDING"||old.payments.length!==1||old.payments[0].method!=="cod"||old.payments[0].status!=="PENDING"||!old.payments[0].amount.equals(old.total)))throw new CheckoutError("Confirm actual COD receipt only after delivery.",409);
        const reference=typeof opts?.settlementReference==="string"?opts.settlementReference.trim():"";
        if(collecting&&!/^[A-Za-z0-9 _./-]{3,100}$/.test(reference))throw new CheckoutError("Record the actual courier remittance reference.",409);
        const cancelling=status==="CANCELLED"&&old.status!=="CANCELLED";
        if(cancelling&&(!old.requestHash||old.paymentStatus!=="PENDING"||old.payments.some(p=>p.status!=="PENDING")))throw new CheckoutError("Legacy or paid orders require manual reconciliation.",409);
        if(cancelling){
          for(const item of old.items){
            if(item.variantId)await tx.productVariant.update({where:{id:item.variantId},data:{inventory:{increment:item.quantity}}});
            else await tx.product.update({where:{id:item.productId},data:{inventory:{increment:item.quantity}}});
          }
        }
        const now=new Date();
        if(collecting)await tx.payment.update({where:{id:old.payments[0].id},data:{status:"PAID",transactionId:reference,providerData:{source:"courier_remittance",reviewedAt:now.toISOString(),reviewedBy:opts?.actorId||null}}});
        if(cancelling)await tx.payment.updateMany({where:{orderId:id,status:"PENDING"},data:{status:"FAILED"}});
        const updated=await tx.order.update({where:{id},data:{status:status as OrderStatus,notes,
          ...(status==="SHIPPED"&&!old.shippedAt?{shippedAt:now}:{}),
          ...(status==="DELIVERED"&&!old.deliveredAt?{deliveredAt:now}:{}),
          ...(collecting?{paymentStatus:"PAID",paidAt:now}:{}),
          ...(cancelling?{paymentStatus:"FAILED"}:{})},include:{items:true,payments:true}});
        if(old.status!==status&&["CONFIRMED","SHIPPED","DELIVERED","CANCELLED"].includes(status))await tx.emailJob.create({data:{orderId:id,kind:"ORDER_"+status}});
        if(opts?.actorId)await tx.adminAudit.create({data:{actor:opts.actorId,action:"ORDER_UPDATE",target:id,detail:{from:old.status,to:updated.status,paymentBefore:old.paymentStatus,paymentAfter:updated.paymentStatus,trackingChanged:tracking!==parsed.trackingNumber,...(tracking!==parsed.trackingNumber?{trackingBefore:parsed.trackingNumber,trackingAfter:tracking}:{}),...(collecting?{settlementReference:reference,reconciledAt:now.toISOString()}:{} )}}});
        return {...updated,...parseNotesField(updated.notes)};
      },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    }catch(e){
      if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2034"&&attempt<2)continue;
      throw e;
    }
  }
  throw new CheckoutError("Retry the update.",503);
}

export async function getProductReviews(productId: string) {
  const { prisma } = await import("./index");
  return prisma.review.findMany({
    where: { productId, isApproved: true },
    select:{id:true,rating:true,title:true,body:true,authorName:true,imageUrl:true,createdAt:true},
    orderBy: [{ imageUrl: "desc" }, { createdAt: "desc" }],
  });
}

export async function getReviewStats(productId: string) {
  const reviews = await getProductReviews(productId);
  if (!reviews.length) return { average: 0, count: 0 };
  const sum = reviews.reduce((s: number, r: any) => s + r.rating, 0);
  return { average: sum / reviews.length, count: reviews.length };
}

export async function getAllReviews(opts?: { approvedOnly?: boolean }) {
  const { prisma } = await import("./index");
  return prisma.review.findMany({
    where: opts?.approvedOnly ? { isApproved: true } : undefined,
    orderBy: { createdAt: "desc" },
    include: { product: true },
  });
}

export async function createReview(input: {
  productId: string;
  orderId: string;
  authorEmail: string;
  authorName?: string;
  rating: number;
  title?: string;
  body?: string;
  imageUrl?: string;
}) {
  const email = input.authorEmail.trim().toLowerCase();
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) throw new Error("Rating must be 1–5");

  const order = await getOrderById(input.orderId);
  if (!order) throw new Error("Order not found");
  if ((order as any).email?.toLowerCase() !== email) {
    throw new Error("Email does not match this order");
  }
  const allowed = ["DELIVERED"];
  if (!allowed.includes((order as any).status)) {
    throw new Error("Order is not eligible for review yet");
  }
  const onOrder = ((order as any).items || []).some(
    (i: any) => i.productId === input.productId
  );
  if (!onOrder) throw new Error("Product was not in this order");

  const { prisma } = await import("./index");
  const existing = await prisma.review.findUnique({
    where: {
      productId_orderId: { productId: input.productId, orderId: input.orderId },
    },
  });
  if (existing) throw new Error("You already reviewed this product for this order");
  return prisma.review.create({
    data: {
      productId: input.productId,
      orderId: input.orderId,
      authorEmail: email,
      authorName: input.authorName,
      rating: input.rating,
      title: input.title,
      body: input.body,
      imageUrl: input.imageUrl,
      isApproved: false,
    },
  });
}

export async function moderateReview(id:string,isApproved:boolean,actorId?:string,reason?:string){
  const {prisma}=await import("./index");
  return prisma.$transaction(async tx=>{
    const review=await tx.review.update({where:{id},data:{isApproved}});
    if(actorId)await tx.adminAudit.create({data:{actor:actorId,action:"REVIEW_MODERATION",target:id,detail:{approved:isApproved,reason:reason||"Moderation review"}}});
    return review;
  });
}

export async function getDashboardStats(){
 const {prisma}=await import("./index");
 const result=await prisma.$transaction(async tx=>{
  const [totalOrders,products,awaitingReview,paid,booked,pending,customers,recentOrders]=await Promise.all([
   tx.order.count(),tx.product.count(),tx.order.count({where:{status:"PENDING"}}),
   tx.order.aggregate({where:{status:"DELIVERED",paymentStatus:"PAID"},_sum:{total:true}}),
   tx.order.aggregate({where:{status:{notIn:["CANCELLED","REFUNDED"]},paymentStatus:{in:["PENDING","PAID"]}},_sum:{total:true}}),
   tx.order.aggregate({where:{status:{notIn:["CANCELLED","REFUNDED"]},paymentStatus:"PENDING"},_sum:{total:true}}),
   tx.$queryRaw<{count:number}[]>`SELECT COUNT(DISTINCT "email")::int AS "count" FROM "orders"`,
   tx.order.findMany({orderBy:[{createdAt:"desc"},{id:"desc"}],take:5,select:{id:true,orderNumber:true,email:true,total:true,status:true,paymentStatus:true}})
  ]);
  return {totalOrders,products,awaitingReview,revenue:Number(paid._sum.total??0),booked:Number(booked._sum.total??0),pendingCod:Number(pending._sum.total??0),customers:customers[0]?.count??0,recentOrders};
 },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 return result;
}
