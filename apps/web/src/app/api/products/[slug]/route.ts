import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug } from "@eclat/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const product = await getProductBySlug((await params).slug);
    if (!product || !product.isActive) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (e: any) {
    return NextResponse.json({ error: "Unable to load product" }, { status: 500 });
  }
}
