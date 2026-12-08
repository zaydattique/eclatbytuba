/**
 * Prisma seed — categories + products from catalog-seed.
 * Requires DATABASE_URL pointing at a reachable Postgres.
 *
 * Usage: pnpm db:seed  (from root) or pnpm --filter @eclat/db db:seed
 */
import { PrismaClient } from "@prisma/client";
import catalogSeed from "./catalog-seed";
import {editorial,correctedCategories} from "./catalog-editorial";

const prisma = new PrismaClient();

async function main() {
  const seed = catalogSeed as {
    categories: Array<{
      id: string;
      name: string;
      slug: string;
      description?: string | null;
      imageUrl?: string | null;
      sortOrder?: number;
      isActive?: boolean;
    }>;
    products: Array<{
      id: string;
      name: string;
      slug: string;
      description?: string | null;
      fullDescription?: string | null;
      price: number | string;
      compareAtPrice?: number | string | null;
      sku?: string | null;
      inventory?: number;
      trackInventory?: boolean;
      isActive?: boolean;
      isFeatured?: boolean;
      categoryId?: string | null;
      images?: string[];
      tags?: string[];
      metadata?: unknown;
    }>;
  };

  console.log(`Seeding ${seed.categories.length} categories...`);
  for (const c of seed.categories) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      create: {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description ?? null,
        imageUrl: c.imageUrl ?? null,
        sortOrder: c.sortOrder ?? 0,
        isActive: c.isActive ?? true,
      },
      update: {},
    });
  }

  console.log(`Seeding ${seed.products.length} products...`);
  for (const p of seed.products) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      create: {
        id: p.id,
        name: p.name.replace(/\s*\(100% Original\)\s*Imported/gi,"").trim(),
        slug: p.slug,
        description: editorial[p.slug] ?? p.description ?? null,
        fullDescription: editorial[p.slug] ?? p.fullDescription ?? null,
        price: p.price,
        compareAtPrice: p.compareAtPrice ?? null,
        sku: p.sku ?? null,
        inventory: 0,
        trackInventory: true,
        isActive: p.isActive ?? true,
        isFeatured: p.isFeatured ?? false,
        categoryId: correctedCategories[p.slug] ?? p.categoryId ?? null,
        images: p.images ?? [],
        tags: p.tags ?? [],
        metadata: (p.metadata as import("@prisma/client").Prisma.InputJsonValue) ?? undefined,
      },
      update: {},
    });
    const variants=(p.metadata as {variants?:{code:string;name:string}[]}|undefined)?.variants ?? [];
    for(const v of variants){
      if(typeof v.code!=="string"||typeof v.name!=="string")continue;
      const id=product.id+"-"+v.code;
      await prisma.productVariant.upsert({where:{id},create:{id,productId:product.id,name:v.code+" "+v.name,options:{shade:v.name,code:v.code},inventory:0,isActive:true},update:{}});
    }
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
