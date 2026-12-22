import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export * from "@prisma/client";
export default prisma;

export {
  getCategories,
  getProducts,
  getProductBySlug,
  getProductById,
  createProduct,
  updateProduct,
  getAllProductImages,
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  getDashboardStats,
  getProductReviews,
  getReviewStats,
  getAllReviews,
  createReview,
  moderateReview,
} from "./data";

export {
  recordHit,
  getHits,
  summarizeAnalytics,
} from "./analytics-store";

export {
  getSettings,
  getPublicSettings,
  getAdminSettings,
  updateSettings,
} from "./settings-store";
export type { StoreSettings, PaymentMethodId } from "./settings-store";

export {
  CheckoutError,
  validateEmail,
  normalizeCheckoutItems,
  computeOrderTotals,
  computeLineTotal,
  generateOrderNumber,
  assertFinancialInvariants,
  normalizeIdempotencyKey,
  resolveCheckoutLine,
  checkoutQuote,
  QuoteChangedError,
  normalizePhone,
} from "./checkout";

export {getStoreContent,saveStoreContent,getContentRevision,publishContentRevision,ContentConflict} from "./content-store";

export {normalizeCode,discountAmount} from "./discounts";
export {manageReturn} from "./returns";

export {buildBrowsingEvent} from "./marketing";

export {editorial as catalogEditorial,shoppingNotes,storefrontDescription} from "./catalog-editorial";

export {requestReviewCode,submitVerifiedReview} from "./review-verification";

export {sharedRateLimit,trustedClientIp,rateBucket} from "./shared-rate-limit";
export {publicGuides,publicGuide,guideSlug,validateGuide} from "./guides";
export type {GuideContent} from "./guides";

export {getSeoPage,publishedSeoPages,saveSeoPage,seoPagePath,existingSeoPath,getSeoRedirects,saveSeoRedirects,resolveSeoRedirect,seoRedirectVersion} from "./seo-pages";
export type {SeoPageContent,SeoPageRecord,SeoRedirect} from "./seo-pages";
export {validateProductEditorial,emptyProductEditorial} from "./seo-pages";
export type {ProductEditorial} from "./seo-pages";

export {getPlannerConfig,savePlannerConfig} from "./seo-pages";
export type {PlannerConfig} from "./seo-pages";
