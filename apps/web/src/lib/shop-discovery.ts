import type {Product} from "./products";
export const looks=[
 {id:"everyday",label:"Everyday",copy:"Easy pieces for your daily makeup.",categories:["lip-gloss","face","eyes","cosmetic-kits"],terms:/everyday|mini glam|tint|balm|concealer|mascara/i},
 {id:"soft-glam",label:"Soft glam",copy:"Soft colour and finishing touches.",categories:["lip-gloss","lipstick","face","eyes"],terms:/nude|mauve|pink|gloss|blush|highlighter/i},
 {id:"party",label:"Party",copy:"A little more colour for your next event.",categories:["eyes","lip-sets","cosmetic-kits","nails"],terms:/glitter|red|glam|palette|liner|deal/i},
 {id:"wedding",label:"Wedding",copy:"Build a coordinated occasion look.",categories:["cosmetic-kits","eyes","face","lip-sets"],terms:/ultimate|glam|palette|lash|deal/i},
 {id:"pink",label:"Pink look",copy:"Pink-themed picks and lip colours.",categories:["lip-gloss","lip-sets","cosmetic-kits","lipstick"],terms:/pink|rose|mauve/i},
 {id:"brown",label:"Brown look",copy:"Warm and neutral colour ideas.",categories:["lip-gloss","lipstick","cosmetic-kits","nails"],terms:/brown|nude|brun|neutral/i},
 {id:"gift",label:"Gifts",copy:"Choose a little treat for someone.",categories:["cosmetic-kits","lip-sets","lipstick","nails"],terms:/set|pack|deal|bundle|palette/i}
] as const;
export function available(p:Product){return p.isActive!==false&&p.trackInventory!==false&&(p.variants?.length||p.metadata?.variants?.length?!!p.variants?.some(v=>v.isActive&&v.inventory>0):p.inventory>0)}
export function lowestPrice(p:Product){return priceRange(p).min}
function words(p:Product){return [p.name,p.slug,p.description,...p.tags,...(p.variants||[]).filter(v=>v.isActive&&v.inventory>0).map(v=>v.name)].join(" ")}
export function matchesLook(p:Product,id:string){const look=looks.find(l=>l.id===id);if(!look)return true;const exact=look.terms.test(words(p));return id==="pink"||id==="brown"?exact:exact||look.categories.some(c=>c===p.category?.slug)}
const complements:Record<string,string[]>={"lip-gloss":["lipstick","lip-sets"],"lipstick":["lip-gloss","lip-sets"],"lip-sets":["eyes","nails"],"cosmetic-kits":["tools","nails"],"eyes":["lip-gloss","lipstick"],"face":["tools","lip-gloss"],"nails":["lip-gloss","lipstick"],"tools":["face"]};
export function complementary(products:Product[],bag:Product[],excluded:string[],limit=3){const categories=new Set(bag.map(p=>p.category?.slug));const target=new Set(bag.flatMap(p=>complements[p.category?.slug||""]||[]));if(!target.size)return [];return products.filter(p=>available(p)&&!excluded.includes(p.slug)&&!categories.has(p.category?.slug)&&target.has(p.category?.slug||"")&&!!p.images[0]).sort((a,b)=>lowestPrice(a)-lowestPrice(b)||a.slug.localeCompare(b.slug)).slice(0,limit)}
export function shoppingProduct(p:Product):Product{return {id:p.id,slug:p.slug,name:p.name,description:p.description,price:Number(p.price),images:p.images.slice(0,4),category:p.category,categoryId:p.categoryId,tags:[],inventory:p.inventory,isActive:p.isActive,isFeatured:p.isFeatured,trackInventory:p.trackInventory,variants:(p.variants||[]).filter(v=>v.isActive),metadata:(p.variants?.length||p.metadata?.variants?.length)?{variants:[{}]}:undefined}}

export const shopFinishes=["matte","gloss","shimmer","satin","pearl"] as const;
export type ShopQuery={category?:string;q?:string;sort?:string;look?:string;budget?:string;stock?:string;selection?:string;finish?:string;shade?:string;page?:string};
export function shopScopeHref(category:string|undefined,query:ShopQuery){
  const params=new URLSearchParams();
  for(const key of ["q","sort","look","budget","stock","selection","finish","shade"] as const){
    const value=query[key];if(typeof value==="string"&&(value!==""||key==="selection"))params.set(key,value);
  }
  if(!params.size)return category?"/collections/"+encodeURIComponent(category):"/products";
  if(category)params.set("category",category);
  return "/products?"+params.toString();
}
const normal=(v:unknown)=>String(v??"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const terms=(value:string)=>normal(value).split(/\s+/).filter(Boolean);
export function priceRange(p:Product){
  const active=(p.variants||[]).filter(v=>v.isActive),stocked=active.filter(v=>v.inventory>0&&p.trackInventory!==false);
  const prices=(stocked.length?stocked:active).map(v=>v.price??Number(p.price));
  const base=Number(p.price);
  return {min:prices.length?Math.min(...prices):base,max:prices.length?Math.max(...prices):base};
}
export function searchProduct(p:Product,query:ShopQuery,checkoutEnabled:boolean){
  const q=typeof query.q==="string"?terms(query.q.slice(0,100)):[],shade=typeof query.shade==="string"?terms(query.shade.slice(0,60)):[],finish=typeof query.finish==="string"&&shopFinishes.some(f=>f===query.finish)?query.finish:"";
  if(p.isActive===false)return null;
  const base=normal([p.name,p.slug,p.description,p.category?.name,...p.tags].join(" "));
  const attributes=normal([p.name,...p.tags].join(" "));
  const active=(p.variants||[]).filter(v=>v.isActive),requiresShade=!!p.variants?.length||!!p.metadata?.variants?.length;
  const budget=["1000","2000","3000"].includes(query.budget||"")?Number(query.budget):0;
  // The parent description may enumerate every shade. A query token matching
  // any shade (including a disabled one) must match the actual candidate.
  const shadeTerms=q.filter(t=>(p.variants||[]).some(v=>terms(v.name).includes(t))&&!terms(p.name).includes(t));
  const matches=(s:string,option:string)=>q.every(t=>s.includes(t))&&shadeTerms.every(t=>terms(option).includes(t))&&(!finish||(attributes+" "+option).includes(finish))&&shade.every(t=>option.includes(t));
  const options=active.filter(v=>matches(base+" "+normal(v.name),normal(v.name))).filter(v=>!budget||(checkoutEnabled&&p.trackInventory!==false&&v.inventory>0&&(v.price??Number(p.price))+250<=budget));
  const baseMatch=(!requiresShade&&matches(base,attributes)&&(!budget||(checkoutEnabled&&available(p)&&Number(p.price)+250<=budget)))||(requiresShade&&!active.length&&!shade.length&&!shadeTerms.length&&!budget&&query.stock!=="1"&&matches(base,attributes));
  if(!options.length&&!baseMatch)return null;
  const purchasable=checkoutEnabled&&p.isActive!==false&&p.trackInventory!==false&&(requiresShade?options.some(v=>v.inventory>0):p.inventory>0);
  if(query.stock==="1"&&!purchasable)return null;
  const matching=options.filter(v=>shade.length>0||shadeTerms.length>0||q.some(t=>!base.includes(t)&&normal(v.name).includes(t))||!!finish&&!attributes.includes(finish));
  const exact=matching.length===1?matching[0]:undefined;
  const priced=options.filter(v=>checkoutEnabled&&p.trackInventory!==false&&v.inventory>0);
  const prices=(exact?[exact]:priced.length?priced:options).map(v=>v.price??Number(p.price));
  return {product:p,variantId:exact?.id,matchLabel:exact?.name,matchedUnavailable:!!exact&&(!checkoutEnabled||p.trackInventory===false||exact.inventory<=0),image:exact?.imageUrl??(exact?null:p.images[0]),purchasable:exact?checkoutEnabled&&p.trackInventory!==false&&exact.inventory>0:purchasable,min:prices.length?Math.min(...prices):Number(p.price),max:prices.length?Math.max(...prices):Number(p.price)};
}
