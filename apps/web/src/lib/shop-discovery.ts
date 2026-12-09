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
export function lowestPrice(p:Product){const active=p.variants?.filter(v=>v.isActive&&v.inventory>0)||[];return active.length?Math.min(...active.map(v=>v.price??Number(p.price))):Number(p.price)}
function words(p:Product){return [p.name,p.slug,p.description,...p.tags,...(p.variants||[]).filter(v=>v.isActive&&v.inventory>0).map(v=>v.name)].join(" ")}
export function matchesLook(p:Product,id:string){const look=looks.find(l=>l.id===id);if(!look)return true;const exact=look.terms.test(words(p));return id==="pink"||id==="brown"?exact:exact||look.categories.some(c=>c===p.category?.slug)}
const complements:Record<string,string[]>={"lip-gloss":["lipstick","lip-sets"],"lipstick":["lip-gloss","lip-sets"],"lip-sets":["eyes","nails"],"cosmetic-kits":["tools","nails"],"eyes":["lip-gloss","lipstick"],"face":["tools","lip-gloss"],"nails":["lip-gloss","lipstick"],"tools":["face"]};
export function complementary(products:Product[],bag:Product[],excluded:string[],limit=3){const categories=new Set(bag.map(p=>p.category?.slug));const target=new Set(bag.flatMap(p=>complements[p.category?.slug||""]||[]));if(!target.size)return [];return products.filter(p=>available(p)&&!excluded.includes(p.slug)&&!categories.has(p.category?.slug)&&target.has(p.category?.slug||"")&&!!p.images[0]).sort((a,b)=>lowestPrice(a)-lowestPrice(b)||a.slug.localeCompare(b.slug)).slice(0,limit)}
export function shoppingProduct(p:Product):Product{return {id:p.id,slug:p.slug,name:p.name,description:p.description,price:Number(p.price),images:p.images.slice(0,4),category:p.category,categoryId:p.categoryId,tags:[],inventory:p.inventory,isActive:p.isActive,isFeatured:p.isFeatured,trackInventory:p.trackInventory,variants:(p.variants||[]).filter(v=>v.isActive),metadata:(p.variants?.length||p.metadata?.variants?.length)?{variants:[{}]}:undefined}}
