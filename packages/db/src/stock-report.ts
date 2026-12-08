import {prisma} from "./index";
async function main(){
 const products=await prisma.product.findMany({where:{isActive:true},select:{slug:true,name:true,inventory:true,variants:{select:{name:true,inventory:true,isActive:true}}},orderBy:{slug:"asc"}});
 const inStock=products.filter(p=>p.variants.length?p.variants.some(v=>v.isActive&&v.inventory>0):p.inventory>0);
 console.log(JSON.stringify({activeProducts:products.length,purchasableProducts:inStock.length,zeroStockProducts:products.length-inStock.length,checkoutEnabled:process.env.COD_CHECKOUT_ENABLED==="true"},null,2));
 for(const p of products.filter(p=>/rhode|kiko|everyday-glam/.test(p.slug)))console.log(JSON.stringify(p));
}
main().catch(()=>{console.error("Stock report failed");process.exitCode=1}).finally(()=>prisma.$disconnect());
