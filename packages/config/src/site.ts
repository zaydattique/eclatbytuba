/** Site-wide business facts for SEO, checkout, footer */
export const siteConfig = {
  name: "Éclat by Tuba",
  description:
    "Lahore-based online makeup store. Shop lip sets, gloss and makeup deals with cash on delivery and Rs 250 standard shipping across Pakistan.",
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
  // Owner-approved public support mailbox; deployment may explicitly override it.
  email: process.env.STORE_SUPPORT_EMAIL || "zayd@threezero.agency",
};
