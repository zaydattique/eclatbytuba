import Link from "next/link";
import {siteConfig} from "@eclat/config";
import {getPlannerConfig} from "@eclat/db";
import {editorialMetadata,SeoHeading,SeoSections} from "@/lib/editorial";
import {BasketPlanner} from "./BasketPlanner";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
const base:Metadata={title:{absolute:"Makeup Basket & Gift Planner Pakistan | Éclat by Tuba"},description:"Plan a makeup gift or everyday beauty basket within your PKR budget. Compare available products, delivery costs and alternatives from the current catalogue.",alternates:{canonical:siteConfig.url+"/basket-planner"}};
export async function generateMetadata(){return editorialMetadata("/basket-planner",base)}
export default async function Page(){const config=await getPlannerConfig();return <main className="mx-auto max-w-6xl px-4 py-6 text-[#2D2A2B]">
 <h1 className="text-3xl font-semibold"><SeoHeading path="/basket-planner" fallback="Makeup basket and gift planner"/></h1>
 <p className="mt-3 max-w-3xl text-sm">Build a beauty bag around your budget and occasion. Compare current catalogue prices with delivery included, then add your chosen items to the bag.</p>
 <BasketPlanner/>
 <section className="mt-8 max-w-3xl space-y-3 rounded-xl border bg-white p-4">
 <h2 className="text-xl font-semibold">How to budget for a makeup gift in Pakistan</h2>
 <p>Start with your total spending limit. Subtract standard delivery once per order, then divide the remainder across the products you want. A ready-made makeup deal counts as one catalogue item, even if it contains several pieces.</p>
 <p>Compare individual lip products with a set before buying. Check the listed shades and finish on each product page. A preferred look describes your choice and does not establish skin-tone compatibility.</p>
 <p>Prices and availability can change. Checkout confirms the final amount. Cash on delivery is the available payment method when ordering is enabled.</p>
 <nav className="flex flex-wrap gap-4 text-sm text-[#792845] underline">
 <Link href="/guides/rhode-lip-peptide-pakistan">Rhode lip guide</Link><Link href="/guides/kiko-3d-hydra-pakistan">Kiko shade guide</Link><Link href="/collections/cosmetic-kits">Makeup deals</Link><Link href="/shipping">Delivery policy</Link><Link href="/returns">Returns</Link>
 </nav>
 {!!config.sources?.length&&<section><h3 className="font-semibold">Sources and further reading</h3><ul>{config.sources.map(s=><li key={s.url}><a href={s.url} className="underline">{s.label}</a></li>)}</ul></section>}
 </section><SeoSections path="/basket-planner"/>
 </main>}
