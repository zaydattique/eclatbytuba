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
