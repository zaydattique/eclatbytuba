/** Site-wide business facts for SEO, checkout, footer */
export const siteConfig = {
  name: "Éclat by Tuba",
  description:
    "Soft gloss beauty for Pakistan — lip sets, Kiko, Rhode peptide & kits. Nationwide COD, shipping Rs 250. Verified reviews only.",
  url: process.env.NEXT_PUBLIC_APP_URL || "https://eclatbytuba.store",
  ogImage: "/og.png",
  shipping: {
    cod: true,
    nationwide: true,
    costPkr: 250,
    label: "All Pakistan · COD · Shipping Rs 250",
  },
  currency: "PKR",
  whatsapp: "923284824079",
  whatsappDisplay: "+92 328 4824079",
  email: process.env.STORE_SUPPORT_EMAIL || undefined,
};
