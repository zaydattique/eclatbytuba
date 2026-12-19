import "./guide-author-check";
import {buyingGuides,guideDirectory} from "../apps/web/src/lib/buying-guides";
const expected=[
  "kiko-clear-vs-pink-lip-gloss",
  "kiko-brun-rose-vs-pearly-mauve",
  "rhode-lip-tint-vs-peptide-set",
  "makeup-gifts-pakistan",
  "lip-gloss-under-2000-pakistan",
  "lip-liner-gloss-combo-pakistan",
  "makeup-kits-under-3000-pakistan",
  "pink-vs-brown-beauty-kit",
  "mini-vs-everyday-glam-kit",
  "mini-capsule-vs-lipstick-set",
  "nude-nail-polish-four-vs-five-pack",
  "press-on-nails-vs-nail-polish",
  "bb-cream-vs-skin-tint-vs-foundation",
  "makeup-sponge-vs-brush",
  "liquid-vs-dry-eyeliner-pakistan",
  "eye-makeup-under-1500-delivered",
  "makeup-tools-under-1000-delivered",
  "kiko-golden-red-vs-amaryllis-red",
  "three-vs-nine-piece-lip-combo",
  "party-makeup-deals-pakistan",
  "wedding-full-makeup-deals-pakistan",
  "birthday-makeup-gifts-pakistan",
  "engagement-makeup-gifts-pakistan",
  "rhode-vs-kiko",
  "rhode-lip-peptide-pakistan",
  "kiko-3d-hydra-pakistan",
  "lip-sets-under-2000",
  "everyday-glam-kit"
];
function assert(ok:boolean,detail:string){if(!ok)throw Error(detail)}
assert(buyingGuides.length===23,"Legacy data-backed guide count changed; review migration manifest");
assert(guideDirectory.length===expected.length,"Legacy guide count changed");
assert(new Set(guideDirectory.map(g=>g.href)).size===expected.length,"Duplicate guide URL");
assert(JSON.stringify(guideDirectory.map(g=>g.slug).sort())===JSON.stringify([...expected].sort()),"Legacy URL inventory changed");
for(const g of buyingGuides){const item=guideDirectory.find(x=>x.slug===g.slug);assert(!!item&&item.title===g.title&&item.blurb===g.desc,"Guide directory must preserve legacy title and summary: "+g.slug)}
for(const g of guideDirectory){assert(g.href==="/guides/"+g.slug&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(g.slug),"Invalid canonical guide path: "+g.slug)}
console.log("Legacy guide inventory: 28 unique paths, 23 data-backed entries and 5 bespoke routes.");
import {prisma,publicGuides,validateGuide} from "../packages/db/src/index";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
async function migration(){
 if(process.env.CI!=="true"||new URL(process.env.DATABASE_URL??"").hostname!=="127.0.0.1"||new URL(process.env.DATABASE_URL??"").pathname!=="/eclat_test")throw Error("Disposable guide fixture required");
 const rows=await publicGuides();
 assert(rows.length===28,"All migrated guides public");
 for(const r of rows)validateGuide(r);
 const authorFixture={...rows[0],author:"zaid-attique"};
 assert(validateGuide(authorFixture).author==="zaid-attique","Author assignment must round-trip");
 assert(validateGuide({...authorFixture,author:"store"}).author==="store","Store override must round-trip");
 let invalid=false;try{validateGuide({...authorFixture,author:"unknown-person"})}catch{invalid=true}
 assert(invalid,"Unrecognised author must be rejected");
 for(const g of buyingGuides){const r=rows.find(x=>x.slug===g.slug);assert(!!r&&g.title===r.title&&g.desc===r.desc&&JSON.stringify(g.sections)===JSON.stringify(r.sections),"Original guide content changed "+g.slug)}
 const first=rows[0],before=await prisma.guide.findUniqueOrThrow({where:{slug:first.slug}});
 try{
 await prisma.guide.update({where:{slug:first.slug},data:{draft:{...first,title:"CI preserved draft"},version:{increment:1}}});
 const sql=readFileSync(resolve(__dirname,"../packages/db/prisma/migrations/20261219000000_guides/migration.sql"),"utf8");
 for(const line of sql.split("\n").filter(l=>l.startsWith("INSERT INTO guides")))await prisma.$executeRawUnsafe(line);
 const after=await prisma.guide.findUniqueOrThrow({where:{slug:first.slug}});
 assert((after.draft as {title:string}).title==="CI preserved draft","Migration replay overwrote draft");
 assert((await publicGuides()).length===28,"Migration replay duplicated guides");
 }finally{await prisma.guide.update({where:{slug:first.slug},data:{draft:before.draft as any,version:before.version,updatedAt:before.updatedAt}})}
 console.log("Guide migration: 28 canonical paths, preserved 23 data-backed bodies, repeat import preserves existing edits.");
}
migration().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());
