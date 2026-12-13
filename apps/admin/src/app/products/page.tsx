import {requirePage} from "@/lib/access";
import Link from "next/link";
import { Badge, Button } from "@eclat/ui";
import { getAdminProducts } from "@/lib/data";

export const metadata = { title: "Products" };

function searchGaps(p:any){
  const active=(p.variants||[]).filter((v:any)=>v.isActive);
  const photoGap=!(p.images||[]).some(Boolean)||active.some((v:any)=>!v.imageUrl);
  const metadata=p.metadata||{},merchant=metadata.merchant||{};
  const identityGap=metadata.discoveryApproved!==true||!metadata.brand?.trim?.()||merchant.approved!==true||(active.length?active.some((v:any)=>!merchant.variants?.[v.id]?.gtin&&!merchant.variants?.[v.id]?.mpn&&merchant.variants?.[v.id]?.noIdentifiers!==true):!merchant.gtin&&!merchant.mpn&&merchant.noIdentifiers!==true);
  return {photoGap,identityGap};
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; readiness?: string }>;
}) {
  await requirePage("/products");
  const sp = (await searchParams) || {};
  const q = (sp.q || "").toLowerCase().trim();
  let products = await getAdminProducts();
  const live=products.filter(p=>p.isActive);
  const missingPhotos=live.filter(p=>searchGaps(p).photoGap).length;
  const missingIdentity=live.filter(p=>searchGaps(p).identityGap).length;
  const merchantReady=live.filter(p=>!searchGaps(p).photoGap&&!searchGaps(p).identityGap).length;
  if (q) {
    products = products.filter(
      (p: any) =>
        p.name?.toLowerCase().includes(q) ||
        p.slug?.toLowerCase().includes(q) ||
        p.category?.name?.toLowerCase().includes(q)
    );
  }

  if(sp.readiness==="photos")products=products.filter(p=>p.isActive&&searchGaps(p).photoGap);
  if(sp.readiness==="identity")products=products.filter(p=>p.isActive&&searchGaps(p).identityGap);
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#2D2A2B]">Products</h1>
          <p className="mt-1 text-sm text-[#6B5E62]">{products.length} products</p>
        </div>
        <div className="flex flex-wrap gap-2"><Link href="/products/import" className="rounded-xl border bg-white px-4 py-3 text-sm">Import CSV</Link><a href="/api/export?kind=products" className="rounded-xl border bg-white px-4 py-3 text-sm">Export CSV</a><Link href="/products/new">
          <Button>Add Product</Button>
        </Link></div>
      </div>

      <section aria-label="Search listing checks" className="mt-4 rounded-xl border bg-white p-3">
        <h2 className="font-semibold">Search listing checks</h2>
        <p className="mt-1 text-xs">Active catalogue only. These checks flag missing fields, not Google acceptance. Verify actual product packaging and photographs before approval.</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link href="/products" className="rounded-lg border px-3 py-2">All products</Link>
          <span className="rounded-lg border px-3 py-2">Photo &amp; identity checks complete: {merchantReady}/{live.length}</span>
          <Link href="/products?readiness=photos" className="rounded-lg border px-3 py-2">Missing photos: {missingPhotos}</Link>
          <Link href="/products?readiness=identity" className="rounded-lg border px-3 py-2">Identity details to check: {missingIdentity}</Link>
        </div>
      </section>
      <form className="mt-4" method="get">
        {sp.readiness&&<input type="hidden" name="readiness" value={sp.readiness}/>} 
        <input
          name="q"
          defaultValue={sp.q || ""}
          placeholder="Search name, slug, category…"
          className="w-full max-w-md rounded-[12px] border border-[#F0D6E0] bg-white px-3 py-2 text-sm text-[#2D2A2B] placeholder:text-[#6B5E62] focus:outline-none focus:ring-2 focus:ring-[#C45C7A]/40"
        />
      </form>

      <div
        className="mt-6 overflow-x-auto rounded-[24px] border border-[#F0D6E0] bg-white"
        style={{
          boxShadow:
            "0 4px 20px rgba(196, 92, 122, 0.08), 0 1px 3px rgba(196, 92, 122, 0.04)",
        }}
      >
        <table className="min-w-full divide-y divide-[#F0D6E0]">
          <thead className="bg-[#FFF0F5]">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                Product
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                Category
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                Price
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                Inventory
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0D6E0]">
            {products.map((product: any) => (
              <tr key={product.id} className="hover:bg-[#FFF0F5]/60">
                <td className="whitespace-nowrap px-6 py-4">
                  <Link
                    href={`/products/${product.id}`}
                    className="font-medium text-[#2D2A2B] hover:text-[#C45C7A]"
                  >
                    {product.name}
                  </Link>
                  <div className="text-xs text-[#6B5E62]">{product.slug}</div>
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-[#6B5E62]">
                  {product.category?.name || "—"}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm text-[#2D2A2B]">
                  PKR {Number(product.price).toLocaleString()}
                </td>
                <td className="whitespace-nowrap px-6 py-4 text-sm">
                  {product.variants.length?product.variants.reduce((n:number,v:{inventory:number})=>n+v.inventory,0):product.inventory}
                  {!product.variants.length && product.inventory != null && product.inventory <= 10 && product.inventory > 0 && (
                    <span className="ml-2 text-xs text-[#C49A3C]">low</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-6 py-4">
                  <div className="flex flex-wrap gap-1">
                    {product.isActive ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="outline">Inactive</Badge>
                    )}
                    {product.isFeatured && <Badge variant="secondary">Featured</Badge>}
                    {product.isActive&&searchGaps(product).photoGap&&<Badge variant="outline">Photo needed</Badge>}
                    {product.isActive&&searchGaps(product).identityGap&&<Badge variant="outline">Check identity</Badge>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
