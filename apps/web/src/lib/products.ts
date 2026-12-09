import {
  getProducts as dbGetProducts,
  getProductBySlug as dbGetProductBySlug,
  getCategories as dbGetCategories,
  storefrontDescription,
} from "@eclat/db";

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  fullDescription?: string | null;
  price: number | any;
  compareAtPrice?: number | any | null;
  images: string[];
  category?: { name: string; slug: string } | null;
  categoryId?: string | null;
  tags: string[];
  inventory: number;
  isFeatured: boolean;
  isActive?: boolean;
  updatedAt?: string;
  trackInventory?: boolean;
  sku?: string | null;
  metadata?: any;
  variants?: {id:string;name:string;inventory:number;price:number|null;imageUrl:string|null;isActive:boolean}[];
}

export async function getAllProducts(categorySlug?: string): Promise<Product[]> {
  const products = await dbGetProducts({ categorySlug });
  return products.map(normalize);
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const products = await dbGetProducts({ featured: true });
  return products.map(normalize);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const product = await dbGetProductBySlug(slug);
  return product?.isActive ? normalize(product) : null;
}

export async function getCategories() {
  return (await dbGetCategories()).map(c=>c.slug==="cosmetic-kits"?{...c,name:"Makeup Deals"}:c);
}

function normalize(p: any): Product {
  return {
    id: p.id,
    name: p.slug==="4-rhode-lip-peptide"?"Rhode Lip Peptide Set of 4":String(p.name).replace(/\s*\(100% Original\)\s*Imported/gi,"").replace(/\b100%\s+original\b/gi,"").trim().replace(/\bBeauty Kit\b/gi,"Makeup Deal").replace(/\bGlam Kit\b/gi,"Glam Deal").replace(/\bGlam Bundle\b/gi,"Glam Deal").replace(/\bUltimate Makeup Bundle\b/gi,"Ultimate Makeup Deal"),
    slug: p.slug,
    description: p.metadata?.customProductDescription||storefrontDescription(p.slug,p.description),
    fullDescription: p.fullDescription,
    updatedAt: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : undefined,
    trackInventory: p.trackInventory,
    sku:p.sku??null,
    price: Number(p.price),
    compareAtPrice: p.compareAtPrice != null ? Number(p.compareAtPrice) : null,
    images: p.images || [],
    category: p.category
      ? { name: p.category.slug==="cosmetic-kits"?"Makeup Deals":p.category.name, slug: p.category.slug }
      : null,
    categoryId: p.categoryId,
    tags: p.tags || [],
    inventory: p.variants?.length ? p.variants.filter((v:any)=>v.isActive).reduce((sum:number,v:any)=>sum+v.inventory,0) : p.inventory ?? 0,
    isFeatured: p.isFeatured ?? false,
    isActive: p.isActive ?? true,
    metadata: p.metadata || null,
    variants: (p.variants||[]).map((v:any)=>({id:v.id,name:v.name,inventory:v.inventory,price:v.price==null?null:Number(v.price),imageUrl:v.imageUrl,isActive:v.isActive})),
  };
}
