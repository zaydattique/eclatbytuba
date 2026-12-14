/** Persistent non-secret settings. Payment and email credentials are environment-only. */

export type PaymentMethodId =
  | "cod"
  | "bank"
  | "jazzcash"
  | "easypaisa"
  | "customGateway"
  | "stripe";

export type StoreSettings = {
  payments: {
    cod: { enabled: boolean };
    bank: {
      enabled: boolean;
      accountName: string;
      accountNumber: string;
      bankName: string;
    };
    jazzcash: { enabled: boolean; merchantId: string; password: string };
    easypaisa: { enabled: boolean; storeId: string; accountNumber: string };
    /** Any Pakistan third-party gateway — connect credentials in admin later */
    customGateway: {
      enabled: boolean;
      providerName: string;
      merchantId: string;
      apiKey: string;
      webhookSecret: string;
      checkoutUrl: string;
      instructions: string;
    };
    /** Placeholder only — Stripe is not available for most Pakistan businesses */
    stripe: { enabled: boolean; publishableKey: string; secretKey: string };
  };
  email: {
    resendApiKey: string;
    fromEmail: string;
    fromName: string;
    orderConfirmation: boolean;
    shippingUpdate: boolean;
    reviewRequest: boolean;
  };
  play: {
    enabled: boolean;
    tipText: string;
  };
  pixels: {
    metaPixelId: string;
    gaId: string;
  };
};

const DEFAULTS: StoreSettings = {
  payments: {
    cod: { enabled: true },
    bank: {
      enabled: false,
      accountName: "",
      accountNumber: "",
      bankName: "",
    },
    jazzcash: { enabled: false, merchantId: "", password: "" },
    easypaisa: { enabled: false, storeId: "", accountNumber: "" },
    customGateway: {
      enabled: false,
      providerName: "",
      merchantId: "",
      apiKey: "",
      webhookSecret: "",
      checkoutUrl: "",
      instructions:
        "Pay via the linked gateway. We will confirm your order after payment.",
    },
    stripe: { enabled: false, publishableKey: "", secretKey: "" },
  },
  email: {
    resendApiKey: "",
    fromEmail: "orders@eclatbytuba.store",
    fromName: "Éclat by Tuba",
    orderConfirmation: true,
    shippingUpdate: true,
    reviewRequest: true,
  },
  play: {
    enabled: true,
    tipText: "Discover a little beauty treat today ✨",
  },
  pixels: {
    metaPixelId: "",
    gaId: "",
  },
};


type Editable = Pick<StoreSettings, "play" | "pixels">;
function validated(value: unknown): Editable {
  if (!value || typeof value !== "object") throw new Error("Invalid settings");
  const v = value as Partial<Editable>;
  if (!v.play || !v.pixels || typeof v.play.enabled !== "boolean" ||
      typeof v.play.tipText !== "string" || v.play.tipText.length > 200 ||
      typeof v.pixels.metaPixelId !== "string" || !/^(?:[0-9]{5,30})?$/.test(v.pixels.metaPixelId) ||
      typeof v.pixels.gaId !== "string" || !/^(?:G-[A-Z0-9]{4,20})?$/.test(v.pixels.gaId)) {
    throw new Error("Invalid settings: check tip length and tracking ID formats");
  }
  return {play:{enabled:v.play.enabled,tipText:v.play.tipText.trim()},
    pixels:{metaPixelId:v.pixels.metaPixelId,gaId:v.pixels.gaId}};
}
export async function getSettings(): Promise<StoreSettings> {
  const { prisma } = await import("./index");
  const row = await prisma.setting.findUnique({where:{key:"storefront-v1"}});
  const editable = row ? validated(row.value) : {play:DEFAULTS.play,pixels:DEFAULTS.pixels};
  return {...structuredClone(DEFAULTS),...editable};
}
export async function getPublicSettings() {
  const s = await getSettings();
  return {payments:{cod:{enabled:process.env.COD_CHECKOUT_ENABLED==="true"},bank:{enabled:false},jazzcash:{enabled:false},easypaisa:{enabled:false},
    customGateway:{enabled:false},stripe:{enabled:false}},play:s.play,
    pixels:{
      metaPixelId:s.pixels.metaPixelId || (/^[0-9]{5,30}$/.test(process.env.NEXT_PUBLIC_META_PIXEL_ID || "") ? process.env.NEXT_PUBLIC_META_PIXEL_ID : "") || "",
      gaId:s.pixels.gaId || (/^G-[A-Z0-9]{4,20}$/.test(process.env.NEXT_PUBLIC_GA_ID || "") ? process.env.NEXT_PUBLIC_GA_ID : "") || ""
    }};
}
export async function updateSettings(value: unknown,actor?:string) {
  const editable = validated(value);
  const { prisma } = await import("./index");
  await prisma.$transaction(async tx=>{await tx.setting.upsert({where:{key:"storefront-v1"},create:{key:"storefront-v1",value:editable},update:{value:editable}});if(actor)await tx.adminAudit.create({data:{actor,action:"SETTINGS_UPDATE",target:"storefront-v1",detail:{fields:["play","pixels"]}}})});
  return editable;
}
export async function getAdminSettings(): Promise<Editable> {
  const {play,pixels}=await getSettings();
  return {play,pixels};
}
