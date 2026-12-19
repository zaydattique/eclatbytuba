// The owner explicitly attributed these 58 published buying guides to Zayd A.
// Do not assign unrelated, future CMS guides to a person automatically.
export type GuideAuthorKey = "store" | "zaid-attique";
export const guideContributor = {
  key: "zaid-attique",
  name: "Zaid Attique",
  byline: "Zayd A.",
  alternateNames: ["Zayd Attique", "Zayd A."],
  path: "/authors/zaid-attique",
  professionalProfile: "https://threezero.agency/author/zayd-a",
  bio: "Editorial contributor to Éclat by Tuba’s shopping guides, focusing on product comparisons, catalogue information, delivered prices and buying decisions."
} as const;
export const attributedGuideSlugs: ReadonlySet<string> = new Set([
  "bb-cream-vs-skin-tint-vs-foundation",
  "birthday-makeup-gifts-pakistan",
  "engagement-makeup-gifts-pakistan",
  "everyday-glam-kit",
  "eye-makeup-under-1500-delivered",
  "kiko-3d-hydra-pakistan",
  "kiko-brun-rose-vs-pearly-mauve",
  "kiko-clear-vs-pink-lip-gloss",
  "kiko-clifton-karachi",
  "kiko-dha-phase-2-islamabad",
  "kiko-dha-phase-3-lahore",
  "kiko-dha-phase-6-lahore",
  "kiko-f-6-islamabad",
  "kiko-f-8-islamabad",
  "kiko-golden-red-vs-amaryllis-red",
  "kiko-gulberg-iii-lahore",
  "kiko-johar-town-lahore",
  "kiko-walton-lahore",
  "lip-gloss-under-2000-pakistan",
  "lip-liner-gloss-combo-pakistan",
  "lip-sets-under-2000",
  "liquid-vs-dry-eyeliner-pakistan",
  "makeup-gifts-pakistan",
  "makeup-kits-under-3000-pakistan",
  "makeup-sponge-vs-brush",
  "makeup-tools-under-1000-delivered",
  "mini-capsule-vs-lipstick-set",
  "mini-vs-everyday-glam-kit",
  "nude-nail-polish-four-vs-five-pack",
  "party-makeup-deals-pakistan",
  "pink-vs-brown-beauty-kit",
  "premium-lips-askari-xi-lahore",
  "premium-lips-bahria-enclave-islamabad",
  "premium-lips-bahria-town-lahore",
  "premium-lips-bath-island-karachi",
  "premium-lips-cantt-lahore",
  "premium-lips-dha-phase-2-karachi",
  "premium-lips-dha-phase-4-karachi",
  "premium-lips-dha-phase-5-karachi",
  "premium-lips-dha-phase-5-lahore",
  "premium-lips-dha-phase-6-karachi",
  "premium-lips-dha-phase-7-karachi",
  "premium-lips-dha-phase-8-karachi",
  "premium-lips-e-11-islamabad",
  "premium-lips-e-7-islamabad",
  "premium-lips-f-10-islamabad",
  "premium-lips-f-11-islamabad",
  "premium-lips-f-7-islamabad",
  "premium-lips-g-11-islamabad",
  "premium-lips-model-town-lahore",
  "premium-lips-pechs-karachi",
  "press-on-nails-vs-nail-polish",
  "rhode-lip-peptide-pakistan",
  "rhode-lip-peptide-set-dha-phase-4-lahore",
  "rhode-lip-tint-vs-peptide-set",
  "rhode-vs-kiko",
  "three-vs-nine-piece-lip-combo",
  "wedding-full-makeup-deals-pakistan",
]);
export function isGuideAuthorKey(value: unknown): value is GuideAuthorKey {
  return value === "store" || value === "zaid-attique";
}
export function resolveGuideAuthor(guide: {slug: string; author?: GuideAuthorKey}): GuideAuthorKey {
  return isGuideAuthorKey(guide.author) ? guide.author : attributedGuideSlugs.has(guide.slug) ? "zaid-attique" : "store";
}
export function guidePerson(base: string) {
  const url = base + guideContributor.path;
  return {"@type":"Person","@id":url+"#person",name:guideContributor.name,alternateName:[...guideContributor.alternateNames],url,description:guideContributor.bio,sameAs:[guideContributor.professionalProfile]};
}
