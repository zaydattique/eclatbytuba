import {available,priceRange} from "@/lib/shop-discovery";
import {getAllProducts} from "@/lib/products";import {WishlistPageClient} from "./WishlistPageClient";import type {Metadata} from "next";
export const metadata:Metadata={title:"Your favourites",robots:{index:false,follow:true}};
export default async function WishlistPage(){const all=await getAllProducts();return <WishlistPageClient products={all.map(p=>({productId:p.id,name:p.name,price:priceRange(p).min,maxPrice:priceRange(p).max,checkoutEnabled:process.env.COD_CHECKOUT_ENABLED==="true",imageUrl:p.images[0]||null,href:"/products/"+p.slug,inventory:available(p)?p.inventory:0,slug:p.slug}))}/>}
