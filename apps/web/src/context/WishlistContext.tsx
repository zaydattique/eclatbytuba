"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {trackEvent} from "@/components/AnalyticsBeacon";
type Saved={slugs:string[];ready:boolean;toggle:(slug:string,id:string,price:number)=>void};
const Context=createContext<Saved|null>(null);
export function WishlistProvider({children}:{children:ReactNode}){const [slugs,setSlugs]=useState<string[]>([]);const [ready,setReady]=useState(false);useEffect(()=>{try{const v:unknown=JSON.parse(localStorage.getItem("eclat_wishlist")||"[]");if(Array.isArray(v))setSlugs(v.filter((x):x is string=>typeof x==="string"&&/^[a-z0-9-]{1,180}$/.test(x)).slice(0,100))}catch{}setReady(true)},[]);useEffect(()=>{if(ready)try{localStorage.setItem("eclat_wishlist",JSON.stringify(slugs))}catch{}},[slugs,ready]);function toggle(slug:string,id:string,price:number){if(!ready)return;const exists=slugs.includes(slug);setSlugs(s=>s.includes(slug)?s.filter(v=>v!==slug):[slug,...s].slice(0,100));if(!exists){trackEvent("add_to_wishlist",{productId:id,value:price,currency:"PKR"});window.dispatchEvent(new CustomEvent("eclat-shopping-feedback",{detail:"wishlist"}))}}return <Context.Provider value={{slugs,ready,toggle}}>{children}</Context.Provider>}
export function useWishlist(){const c=useContext(Context);if(!c)throw Error("Wishlist provider missing");return c}
