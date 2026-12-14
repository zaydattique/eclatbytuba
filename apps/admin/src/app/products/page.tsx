import {requirePage} from "@/lib/access";
import {merchantPhotoUrl,merchantBrand,merchantIdentity,merchantDistinctPhotos,merchantPack,merchantPackRequired} from "@eclat/config";
import Link from "next/link";
import { Badge, Button } from "@eclat/ui";
import { getAdminProducts } from "@/lib/data";

export const metadata = { title: "Products" };

const premium=new Set(["rhode-lip-tint","4-rhode-lip-peptide","kiko-3d-hydra-lipgloss","3-givenchy-rouge-grain-lipstick-set","givenchy-matte-lipstick-nude"]);
function group(p:any){return premium.has(p.slug)||p.category?.slug==="premium"?0:p.category?.slug==="cosmetic-kits"||/\b(?:makeup|glam|beauty|lip essentials|lip tint)\b.*\b(?:kit|bundle|deal)\b/i.test(p.name)?1:2}
const photoStatus=(v:unknown)=>typeof v!=="string"||!v.trim()?"missing":merchantPhotoUrl(v)?"allowed":"rejected";
const localPhoto=(v:unknown)=>photoStatus(v)==="allowed";
function searchGaps(p:any){
  const variants=p.variants||[],active=variants.filter((v:any)=>v.isActive);
  const metadata=p.metadata||{},merchant=metadata.merchant||{};
  const brandValue=merchantBrand(metadata),brand=brandValue!==null;
  const approved=metadata.discoveryApproved===true&&merchant.approved===true&&merchant.condition==="new"&&brand;
  const options=variants.length?active.map((v:any)=>({photo:v.imageUrl,id:merchant.variants?.[v.id],price:Number(v.price??p.price)})):[{photo:p.images?.[0],id:merchant,price:Number(p.price)}];
  const photoSetReady=merchantDistinctPhotos(p.images?.[0],active.map((v:any)=>v.imageUrl));
  const packGap=merchantPackRequired(p)&&!merchantPack(metadata.pack);
  const eligible=approved&&photoSetReady&&!packGap?options.filter((v:any)=>localPhoto(v.photo)&&merchantIdentity(v.id,brandValue??"")&&Number.isFinite(v.price)&&v.price>0).length:0;
  const parentPhoto=photoStatus(p.images?.[0]);
  const shadePhotos=active.map((v:any)=>photoStatus(v.imageUrl));
  const photoStates=[parentPhoto,...shadePhotos];
  const identifierGap=!options.length||options.some((v:any)=>!merchantIdentity(v.id,brandValue??""));
  return {packGap,photoGap:!photoSetReady,duplicatePhoto:photoStates.every(v=>v==="allowed")&&!photoSetReady,missingPhoto:photoStates.includes("missing"),rejectedPhoto:photoStates.includes("rejected"),parentPhoto,missingShade:shadePhotos.filter((v:string)=>v==="missing").length,identifierGap,approvalGap:metadata.discoveryApproved!==true||merchant.approved!==true||merchant.condition!=="new",identityGap:!approved||identifierGap||packGap,eligible,total:options.length,brand};
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string; readiness?: string }>;
}) {
  const actor=await requirePage("/products");
  const sp = (await searchParams) || {};
  const q = (sp.q || "").toLowerCase().trim();
  let products = await getAdminProducts();
  const live=products.filter(p=>p.isActive);
  const missingPhotos=live.filter(p=>searchGaps(p).missingPhoto).length;
  const rejectedPhotos=live.filter(p=>searchGaps(p).rejectedPhoto).length;
  const missingBrand=live.filter(p=>!searchGaps(p).brand).length;
  const missingIdentifiers=live.filter(p=>searchGaps(p).identifierGap).length;
  const pendingApproval=live.filter(p=>searchGaps(p).approvalGap).length;
  const merchantReady=live.filter(p=>searchGaps(p).eligible>0).length;
  const offersReady=live.reduce((n,p)=>n+searchGaps(p).eligible,0);
  if (q) {
    products = products.filter(
      (p: any) =>
        p.name?.toLowerCase().includes(q) ||
        p.slug?.toLowerCase().includes(q) ||
        p.category?.name?.toLowerCase().includes(q)
    );
  }

  if(sp.readiness==="photos")products=products.filter(p=>p.isActive&&searchGaps(p).photoGap);
  if(sp.readiness==="missing-photos")products=products.filter(p=>p.isActive&&searchGaps(p).missingPhoto);
  if(sp.readiness==="rejected-photos")products=products.filter(p=>p.isActive&&searchGaps(p).rejectedPhoto);
  if(sp.readiness==="brand")products=products.filter(p=>p.isActive&&!searchGaps(p).brand);
  if(sp.readiness==="identifiers")products=products.filter(p=>p.isActive&&searchGaps(p).identifierGap);
  if(sp.readiness==="approval")products=products.filter(p=>p.isActive&&searchGaps(p).approvalGap);
  if(sp.readiness==="identity")products=products.filter(p=>p.isActive&&searchGaps(p).identityGap);
  if(sp.readiness==="blocked")products=products.filter(p=>p.isActive&&searchGaps(p).eligible===0);
  products.sort((a,b)=>group(a)-group(b)||a.name.localeCompare(b.name));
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
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Search listing checks</h2>{actor.role==="SUPER_ADMIN"&&<Link href="/products/merchant" className="rounded-lg bg-[#792845] px-3 py-2 text-sm text-white">Bulk Merchant review</Link>}</div>
        <p className="mt-1 text-xs">Active catalogue only. Photo URL checks do not verify image decoding, matching or usage rights. Counts may overlap; these are not Google acceptance. Verify actual product packaging and photographs before approval.</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link href="/products" className="rounded-lg border px-3 py-2">All products</Link>
          <span className="rounded-lg border px-3 py-2">Merchant-ready products: {merchantReady}/{live.length} · {offersReady} offers</span>
          <Link href="/products?readiness=blocked" className="rounded-lg border px-3 py-2">No eligible offers: {live.length-merchantReady}</Link>
          <Link href="/products?readiness=missing-photos" className="rounded-lg border px-3 py-2">Blank photo fields: {missingPhotos}</Link>
          <Link href="/products?readiness=rejected-photos" className="rounded-lg border px-3 py-2">Photo URLs rejected: {rejectedPhotos}</Link>
          <Link href="/products?readiness=brand" className="rounded-lg border px-3 py-2">Brand evidence needed: {missingBrand}</Link>
          <Link href="/products?readiness=identifiers" className="rounded-lg border px-3 py-2">Identifier fields to check: {missingIdentifiers}</Link>
          <Link href="/products?readiness=approval" className="rounded-lg border px-3 py-2">Approval/condition pending: {pendingApproval}</Link>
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
                    href={`/products/${product.id}?${new URLSearchParams({q:typeof sp.q==="string"?sp.q:"",readiness:typeof sp.readiness==="string"?sp.readiness:""}).toString()}`}
                    className="font-medium text-[#2D2A2B] hover:text-[#C45C7A]"
                  >
                    {product.name}
                  </Link>
                  <div className="text-xs text-[#6B5E62]">{product.slug}</div>
                  {product.isActive&&<div className="mt-1 text-xs">{group(product)===0?"Premium · ":group(product)===1?"Makeup deals · ":""}{searchGaps(product).eligible}/{searchGaps(product).total} eligible offers · {searchGaps(product).brand?(product.metadata.unbranded===true?"Unbranded confirmed":product.metadata.brand):"Brand missing"}</div>}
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
                    {product.isActive&&searchGaps(product).parentPhoto==="missing"&&<Badge variant="outline">Parent photo missing</Badge>}
                    {product.isActive&&searchGaps(product).missingShade>0&&<Badge variant="outline">{searchGaps(product).missingShade} shade photos missing</Badge>}
                    {product.isActive&&searchGaps(product).rejectedPhoto&&<Badge variant="outline">Photo URL rejected</Badge>}{product.isActive&&searchGaps(product).duplicatePhoto&&<Badge variant="outline">Duplicate shade photo URL</Badge>}{product.isActive&&searchGaps(product).packGap&&<Badge variant="outline">Pack contents needed</Badge>}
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
