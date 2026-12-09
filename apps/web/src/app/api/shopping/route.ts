import {NextRequest,NextResponse} from "next/server";
import {getAllProducts,getProductBySlug} from "@/lib/products";
import {complementary,shoppingProduct} from "@/lib/shop-discovery";
export const dynamic="force-dynamic";
const opts={headers:{"Cache-Control":"private, no-store"}};
export async function GET(req:NextRequest){
 const params=req.nextUrl.searchParams;
 const slug=params.get("slug");const valid=(v:string)=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)&&v.length<=180;
 try{
 if(slug){if(!valid(slug))return NextResponse.json({error:"Invalid product"}, {status:400,...opts});const p=await getProductBySlug(slug);return p?NextResponse.json({product:shoppingProduct(p)},opts):NextResponse.json({error:"Product unavailable"},{status:404,...opts})}
 const list=[...new Set((params.get("items")||"").split(",").filter(valid))].slice(0,50);
 if(!list.length)return NextResponse.json({products:[],recommendations:[]},opts);
 const all=await getAllProducts();const items=all.filter(p=>list.includes(p.slug));
 return NextResponse.json({products:items.map(shoppingProduct),recommendations:params.get("recommend")==="1"?complementary(all,items,list).map(shoppingProduct):[]},opts)
 }catch{return NextResponse.json({error:"Unable to load shopping selection"},{status:503,...opts})}
}
