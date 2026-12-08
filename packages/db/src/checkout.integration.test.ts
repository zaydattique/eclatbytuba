import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {prisma,createOrder,updateSettings,getPublicSettings} from "./index";
async function main(){
  // This test changes inventory and creates orders: refuse every non-isolated DB.
  if(!process.env.DATABASE_URL?.includes("/eclat_test?")||process.env.CI!=="true")throw new Error("Isolated CI database required");
  const editable={play:{enabled:true,tipText:"CI tip"},pixels:{metaPixelId:"123456789",gaId:"G-TEST1234"}};
  await updateSettings(editable);
  assert.equal((await getPublicSettings()).pixels.metaPixelId,"123456789");
  assert.equal((await prisma.setting.findUniqueOrThrow({where:{key:"storefront-v1"}})).key,"storefront-v1");
  await assert.rejects(()=>updateSettings({...editable,pixels:{...editable.pixels,metaPixelId:"invalid"}}));
  assert.equal(await prisma.product.count(),68);
  assert.equal(await prisma.category.count(),8);
  assert.equal(await prisma.productVariant.count({where:{product:{slug:"kiko-3d-hydra-lipgloss"}}}),6);
  const p=await prisma.product.create({data:{name:"CI only",slug:"ci-"+randomUUID(),price:1250,inventory:2,images:[],tags:[]}});
  const v=await prisma.product.create({data:{name:"CI shade",slug:"ci-"+randomUUID(),price:1000,inventory:0,images:[],tags:[],variants:{create:{name:"Test shade",options:{shade:"Test"},price:1500,inventory:1}}},include:{variants:true}});
  const input={email:"ci@example.test",phone:"03001234567",paymentMethod:"cod",shippingAddress:{fullName:"CI Test",line1:"House 10 Street 5",area:"Gulberg",city:"Lahore",province:"Punjab",country:"PK",shippingMethod:"standard"},items:[{productId:p.id,quantity:1,price:1}],shippingCost:0,idempotencyKey:randomUUID()};
  const [a,b]=await Promise.all([createOrder(input),createOrder(input)]);
  assert.equal(a.id,b.id);assert.equal(Number(a.total),1500);
  assert.equal((await prisma.product.findUniqueOrThrow({where:{id:p.id}})).inventory,1);
  assert.equal(await prisma.emailJob.count({where:{orderId:a.id}}),2);
  assert.equal(a.paymentStatus,"PENDING");assert.equal(a.payments[0].method,"cod");
  await assert.rejects(()=>createOrder({...input,phone:"03111234567"}));
  await assert.rejects(()=>createOrder({...input,idempotencyKey:randomUUID(),paymentMethod:"stripe"}));
  await assert.rejects(()=>createOrder({...input,idempotencyKey:randomUUID(),shippingAddress:{...input.shippingAddress,area:""}}));
  await assert.rejects(()=>createOrder({...input,idempotencyKey:randomUUID(),items:[{productId:p.id,quantity:2}]}));
  await assert.rejects(()=>createOrder({...input,idempotencyKey:randomUUID(),items:[{productId:v.id,quantity:1}]}));
  const shade=await createOrder({...input,idempotencyKey:randomUUID(),items:[{productId:v.id,variantId:v.variants[0].id,quantity:1}]});
  assert.equal(Number(shade.total),1750);assert.equal(shade.items[0].variantId,v.variants[0].id);
  assert.equal((await prisma.productVariant.findUniqueOrThrow({where:{id:v.variants[0].id}})).inventory,0);
  const results=await Promise.allSettled([createOrder({...input,idempotencyKey:randomUUID()}),createOrder({...input,idempotencyKey:randomUUID()})]);
  assert.equal(results.filter(x=>x.status==="fulfilled").length,1);
  assert.equal((await prisma.product.findUniqueOrThrow({where:{id:p.id}})).inventory,0);
  console.log("Database checkout assertions passed");
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>prisma.$disconnect());
