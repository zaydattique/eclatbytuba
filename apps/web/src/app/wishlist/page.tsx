import {getAllProducts} from "@/lib/products";import {WishlistPageClient} from "./WishlistPageClient";import type {Metadata} from "next";
export const metadata:Metadata={title:"Your favourites",robots:{index:false,follow:true}};
export default async function WishlistPage(){const all=await getAllProducts();return <WishlistPageClient products={all.map(p=>({productId:p.id,name:p.name,price:Number(p.price),imageUrl:p.images[0]||null,href:"/products/"+p.slug,inventory:p.inventory,slug:p.slug}))}/>}
