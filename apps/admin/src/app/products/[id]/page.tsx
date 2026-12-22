"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Button, Input } from "@eclat/ui";
import {EditorialFields} from "@/components/EditorialFields";
import type {ProductEditorial} from "@eclat/db";
import {VariantManager} from "./VariantManager";
import { ImageUpload } from "@/components/ImageUpload";

function stable(value:unknown):string{
 if(Array.isArray(value))return "["+value.map(stable).join(",")+"]";
 if(value&&typeof value==="object")return "{"+Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+":"+stable(v)).join(",")+"}";
 return JSON.stringify(value)??"null";
}
export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reload,setReload]=useState(0),[notice,setNotice]=useState(""),[back,setBack]=useState("/products");
  useEffect(()=>{const p=new URLSearchParams(window.location.search),q=p.get("q"),readiness=p.get("readiness"),out=new URLSearchParams();if(q)out.set("q",q);if(readiness)out.set("readiness",readiness);setBack("/products"+(out.size?"?"+out.toString():""));},[]);
  const [error, setError] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [version,setVersion]=useState("");
  const [initialShades,setInitialShades]=useState<Record<string,{inventory:string;price:string;imageUrl:string}>>({});
  const [initialDiscovery,setInitialDiscovery]=useState(""),[discoveryEdited,setDiscoveryEdited]=useState(false);
  const [variants,setVariants]=useState<{id:string;name:string;inventory:string;price:string;updatedAt:string;imageUrl:string;isActive:boolean}[]>([]);
  const [categories,setCategories]=useState<{id:string;name:string}[]>([]);const [categoryId,setCategoryId]=useState("");
  const [draftToken,setDraftToken]=useState(""),[savedSearch,setSavedSearch]=useState(""),[canPublish,setCanPublish]=useState(false);
  const [draftRevision,setDraftRevision]=useState(0),[previewSeo,setPreviewSeo]=useState(false),[seoHistory,setSeoHistory]=useState<{createdAt:string;detail:{snapshot?:{title:string;description:string;editorial:ProductEditorial}}}[]>([]);
  const [editorial,setEditorial]=useState<ProductEditorial>({heading:"",indexable:true,sections:[],faqs:[],links:[],media:[]});
  const [seoTitle,setSeoTitle]=useState(""),[seoDescription,setSeoDescription]=useState("");
  const [canApprove,setCanApprove]=useState(false);
  const [discovery,setDiscovery]=useState<{approved:boolean;merchantApproved:boolean;brand:string;unbranded?:boolean;base:{gtin:string;mpn:string;noIdentifiers?:boolean};identifiers:Record<string,{gtin:string;mpn:string;noIdentifiers?:boolean}>}>({approved:false,merchantApproved:false,brand:"",base:{gtin:"",mpn:""},identifiers:{}});
  const [form, setForm] = useState({
    name: "",
    slug: "",
    price: "",
    compareAtPrice: "",
    inventory: "0",
    description: "",
    isActive: true,
    isFeatured: false,
  });

  useEffect(() => {
    if (!id) return;
    setLoading(true);setVersion("");
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`,{cache:"no-store"});
        if(!res.ok)throw new Error("Unable to load product");
        const data = await res.json();
        const product = data.product;
        if (!product) {
          if (!cancelled) setError("Product not found");
          return;
        }
        if (cancelled) return;
        setForm({
          name: product.name || "",
          slug: product.slug || "",
          price: String(product.price ?? ""),
          compareAtPrice:
            product.compareAtPrice != null ? String(product.compareAtPrice) : "",
          inventory: String(product.inventory ?? 0),
          description: product.description || "",
          isActive: product.isActive ?? true,
          isFeatured: product.isFeatured ?? false,
        });
        const savedDraft=data.editorialDraft;
        setDraftRevision(savedDraft?.revision||0);setDraftToken(savedDraft?.token||"");setCanPublish(data.canApproveDiscovery===true);setSavedSearch(savedDraft?stable({title:savedDraft.title,description:savedDraft.description,editorial:savedDraft.editorial}):"");setSeoHistory(data.editorialHistory||[]);
        setEditorial(savedDraft?.editorial||product.metadata?.editorial||{heading:"",indexable:true,sections:[],faqs:[],links:[],media:[]});
        setImages(product.images || []);setCategoryId(product.categoryId||"");setSeoTitle(savedDraft?.title??product.metadata?.customSeoTitle??"");setSeoDescription(savedDraft?.description??product.metadata?.customSeoDescription??"");const cats=await fetch("/api/categories");if(cats.ok&&!cancelled)setCategories(await cats.json());
        setVersion(product.updatedAt);
        setCanApprove(data.canApproveDiscovery===true);
        const m=product.metadata?.merchant||{};const loadedDiscovery={approved:product.metadata?.discoveryApproved===true,merchantApproved:m.approved===true,brand:typeof product.metadata?.brand==="string"?product.metadata.brand:"",unbranded:product.metadata?.unbranded===true,base:{gtin:typeof m.gtin==="string"?m.gtin:"",mpn:typeof m.mpn==="string"?m.mpn:"",noIdentifiers:m.noIdentifiers===true},identifiers:m.variants&&typeof m.variants==="object"?m.variants:{}};setDiscovery(loadedDiscovery);setInitialDiscovery(JSON.stringify(loadedDiscovery));setDiscoveryEdited(false);
        const loadedShades=(product.variants||[]).map((v:any)=>({id:v.id,name:v.name,inventory:String(v.inventory),price:v.price==null?"":String(v.price),updatedAt:v.updatedAt,imageUrl:v.imageUrl||"",isActive:v.isActive}));
        setVariants(loadedShades);setInitialShades(Object.fromEntries(loadedShades.map((v:{id:string;inventory:string;price:string;imageUrl:string})=>[v.id,{inventory:v.inventory,price:v.price,imageUrl:v.imageUrl}])));
      } catch (e: any) {
        if (!cancelled) setError(e.message || "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id,reload]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(saving||!version)return;
    const stay=(e.nativeEvent as SubmitEvent).submitter?.getAttribute("data-stay")==="true";
    setSaving(true);
    setError("");setNotice("");

    try {
      const res = await fetch(`/api/products`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          expectedUpdatedAt:version,
          variantPatch:true,
          variants:variants.flatMap(v=>{const old=initialShades[v.id];if(!old)return [];const patch={...(v.inventory!==old.inventory?{inventory:v.inventory}:{}),...(v.price!==old.price?{price:v.price}:{}),...(v.imageUrl!==old.imageUrl?{imageUrl:v.imageUrl}:{})};return Object.keys(patch).length?[{id:v.id,expectedUpdatedAt:v.updatedAt,...patch}]:[];}),
          categoryId:categoryId||null,
          ...(canApprove&&discoveryEdited&&JSON.stringify(discovery)!==initialDiscovery?{discovery}:{}),
          name: form.name,
          slug: form.slug,
          price: form.price,
          compareAtPrice: form.compareAtPrice || null,
          inventory: form.inventory,
          description: form.description,
          isActive: form.isActive,
          isFeatured: form.isFeatured,
          images,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update");
      if(stay){setVersion("");setReload(v=>v+1);setNotice("Product saved. Latest product and shade versions loaded.");}else{router.push(back);router.refresh();}
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  async function saveSeoDraft(){
    if(saving||!version)return;
    setSaving(true);setError("");setNotice("");
    try{
      const r=await fetch("/api/products",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"productEditorialDraft",id,revision:draftRevision,token:draftToken,title:seoTitle,description:seoDescription,editorial})});
      const d=await r.json();if(!r.ok)throw Error(d.error||"Draft save failed.");
      setDraftRevision(d.draft.revision);setDraftToken(d.draft.token);setSeoTitle(d.draft.title);setSeoDescription(d.draft.description);setEditorial(d.draft.editorial);setSavedSearch(stable({title:d.draft.title,description:d.draft.description,editorial:d.draft.editorial}));setNotice("Search draft saved. Product remains unchanged.");
    }catch(e){setError(e instanceof Error?e.message:"Draft save failed.")}finally{setSaving(false)}
  }

  const searchSnapshot=stable({title:seoTitle,description:seoDescription,editorial});
  async function publishSeo(){
    if(saving||!draftToken||!canPublish||!window.confirm("Publish the saved search draft?"))return;
    setSaving(true);setError("");setNotice("");
    try{
      const r=await fetch("/api/products",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"publishProductEditorial",id,token:draftToken})});
      const d=await r.json();if(!r.ok)throw Error(d.error||"Publishing failed.");
      setVersion(d.updatedAt);setDraftRevision(0);setDraftToken("");setSavedSearch("");
      setSeoHistory(old=>[{createdAt:new Date().toISOString(),detail:{snapshot:{title:seoTitle,description:seoDescription,editorial}}},...old]);
      setNotice("Search content published. Price and stock were unchanged.");
    }catch(e){setError(e instanceof Error?e.message:"Publishing failed.")}finally{setSaving(false)}
  }

  if (loading) {
    return <p className="text-sm text-[#6B5E62]">Loading product…</p>;
  }

  return (
    <div>
      <div className="mb-8">
        <Link href={back} className="text-sm text-[#6B5E62] hover:text-[#C45C7A]">
          ← Back to products
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-[#2D2A2B]">Edit Product</h1>
      </div>

      {notice&&<p role="status" className="mb-3 rounded-xl border bg-white p-3 text-sm">{notice}</p>}{version&&<div className="mb-4 max-w-3xl rounded-xl border bg-white p-4"><h2 className="font-semibold">Listing checks</h2><p className="text-sm mt-1">{!images.length?"Parent image missing. ":""}{variants.filter(v=>v.isActive&&!v.imageUrl).length} active shade photo fields blank. {discovery.approved&&discovery.merchantApproved?"Owner approval recorded; not Google approval.":"Listing evidence/approval pending."}</p><nav aria-label="Product editor sections" className="mt-3 flex flex-wrap gap-3 text-sm text-[#792845]">{[["overview","Overview"],["variants","Variants"],["search","Search"],["media","Media"],...(canApprove?[["merchant","Merchant"]]:[])].map(([id,label])=><a key={id} href={"#"+id} className="underline">{label}</a>)}</nav></div>}<form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
        <div
          className="space-y-4 rounded-[24px] border border-[#F0D6E0] bg-white p-6"
          style={{
            boxShadow:
              "0 4px 20px rgba(196, 92, 122, 0.08), 0 1px 3px rgba(196, 92, 122, 0.04)",
          }}
        >
          <div id="overview" className="scroll-mt-24"><h2 className="mb-2 font-semibold">Overview</h2>
            <label className="block text-sm font-medium text-[#2D2A2B]">Name</label>
            <Input
              className="mt-1"
              required
              value={form.name}
              onChange={(e) => {setForm({ ...form, name: e.target.value });setDiscovery(d=>({...d,approved:false,merchantApproved:false}))}}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#2D2A2B]">Slug</label>
            <Input
              className="mt-1"
              required
              value={form.slug}
              readOnly
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#2D2A2B]">Price (PKR)</label>
              <Input
                className="mt-1"
                type="number"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#2D2A2B]">Compare at price</label>
              <Input
                className="mt-1"
                type="number"
                value={form.compareAtPrice}
                onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
              />
            </div>
          </div>
          <label className="block text-sm">Collection<select value={categoryId} onChange={e=>setCategoryId(e.target.value)} className="mt-1 w-full rounded-xl border p-3"><option value="">None</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <h2 id="variants" className="scroll-mt-24 font-semibold">Stock & variants</h2>{!variants.length&&<div>
            <label className="block text-sm font-medium text-[#2D2A2B]">Verified available stock</label>
            <Input
              className="mt-1"
              type="number"
              min="0" step="1"
              value={form.inventory}
              onChange={(e) => setForm({ ...form, inventory: e.target.value })}
            />
          </div>}
          {!!variants.length&&<fieldset className="space-y-3"><legend className="font-semibold">Shade stock and prices</legend><p className="text-xs">Enter verified units available for sale. Blank variant price uses the product price. Reload if an order changed stock while editing.</p>{variants.map(v=><div key={v.id} className="rounded-xl border p-3"><p className="mb-2 font-medium">{v.name}</p><div className="grid grid-cols-2 gap-2"><label className="text-sm">Stock<Input type="number" min="0" step="1" required value={v.inventory} onChange={e=>setVariants(prev=>prev.map(x=>x.id===v.id?{...x,inventory:e.target.value}:x))}/></label><label className="text-sm">Price (PKR)<Input type="number" min="0.01" step="0.01" value={v.price} onChange={e=>setVariants(prev=>prev.map(x=>x.id===v.id?{...x,price:e.target.value}:x))}/></label></div><p className="mt-3 text-sm">Shade photo</p><ImageUpload single value={v.imageUrl?[v.imageUrl]:[]} onChange={urls=>{setVariants(prev=>prev.map(x=>x.id===v.id?{...x,imageUrl:urls[0]||""}:x));setDiscovery(d=>({...d,approved:false,merchantApproved:false}))}}/></div>)}</fieldset>}
          <div>
            <label className="block text-sm font-medium text-[#2D2A2B]">Description</label>
            <textarea
              className="mt-1 w-full rounded-[12px] border border-[#F0D6E0] px-3 py-2 text-sm text-[#2D2A2B] focus:outline-none focus:ring-2 focus:ring-[#C45C7A]/40"
              rows={4}
              value={form.description}
              onChange={(e) => {setForm({ ...form, description: e.target.value });setDiscovery(d=>({...d,approved:false,merchantApproved:false}));}}
            />
          </div>
          <fieldset id="search" className="scroll-mt-24 space-y-3 rounded-xl border p-3"><legend className="px-1 font-semibold">Search appearance</legend><label className="block text-sm">SEO title (optional)<Input maxLength={85} value={seoTitle} onChange={e=>setSeoTitle(e.target.value)}/></label><label className="block text-sm">Meta description (optional)<textarea maxLength={160} value={seoDescription} onChange={e=>setSeoDescription(e.target.value)} className="mt-1 w-full rounded-xl border p-3"/></label><p className="text-xs">Leave empty for automatic product title and price-based description. Product URLs stay unchanged.</p><EditorialFields value={editorial} onChange={setEditorial} images={images}/>
          {!!variants.length&&<fieldset className="rounded border p-3"><legend className="font-semibold">Verified shade details</legend>{variants.filter(v=>v.isActive).map(v=>{
           const fact=editorial.shadeFacts?.find(f=>f.id===v.id)||{id:v.id,finish:"",notes:""};
           return <div key={v.id} className="mt-2"><p className="text-sm font-semibold">{v.name}</p>{(["finish","notes"] as const).map(k=><label key={k} className="block text-xs capitalize">{k}<input className="mt-1 w-full rounded border p-2" maxLength={k==="finish"?120:1000} value={fact[k]} onChange={e=>setEditorial(d=>({...d,shadeFacts:[...(d.shadeFacts||[]).filter(f=>f.id!==v.id),{...fact,[k]:e.target.value}]}))}/></label>)}</div>
          })}</fieldset>}
          <div className="flex flex-wrap gap-2"><button type="button" disabled={saving} onClick={()=>void saveSeoDraft()} className="rounded border px-3 py-2 text-sm">Save search draft</button><button type="button" onClick={()=>setPreviewSeo(v=>!v)} className="rounded border px-3 py-2 text-sm">Preview search content</button>{canPublish&&<button type="button" disabled={saving||!draftToken||savedSearch!==searchSnapshot} onClick={()=>void publishSeo()} className="rounded border px-3 py-2 text-sm disabled:opacity-50">Publish saved search draft</button>}</div><p className="text-xs">Search changes are saved and published separately from product prices and stock. Save the draft before publishing.</p>
          {previewSeo&&<article className="rounded bg-[#FFF8F4] p-3"><p className="text-xs">{seoTitle} · {seoDescription}</p><h3 className="font-semibold">{editorial.heading||form.name}</h3>{editorial.sections.map((x,i)=><section key={i}><h4>{x.heading}</h4><p>{x.body}</p></section>)}{editorial.faqs.map((x,i)=><section key={i}><h4>{x.question}</h4><p>{x.answer}</p></section>)}</article>}
          {!!seoHistory.length&&<details><summary className="cursor-pointer text-sm">Search draft history</summary>{seoHistory.map((h,i)=><div key={i} className="border-b py-2 text-xs">{h.createdAt}{h.detail.snapshot&&<button type="button" className="ml-2 underline" onClick={()=>{const v=h.detail.snapshot!;setSeoTitle(v.title);setSeoDescription(v.description);setEditorial(v.editorial)}}>Load revision</button>}</div>)}</details>}</fieldset><div id="media" className="scroll-mt-24"><h2 className="mb-2 font-semibold">Media</h2>
            <label className="mb-2 block text-sm font-medium text-[#2D2A2B]">Images</label>
            <ImageUpload value={images} onChange={urls=>{setImages(urls);setDiscovery(d=>({...d,approved:false,merchantApproved:false}))}} />
          </div>
          {canApprove&&<fieldset id="merchant" onChange={()=>setDiscoveryEdited(true)} className="scroll-mt-24 space-y-3 rounded-xl border p-3"><legend className="px-1 font-semibold">Product identity & search feeds</legend><p className="text-xs">Only approve after checking the actual product, brand, packaging and accurate product photos (existing store CDN or uploaded media). This does not activate external feeds or prove merchant acceptance.</p><label className="block text-sm">Verified brand<Input maxLength={100} value={discovery.brand} disabled={discovery.unbranded===true} onChange={e=>setDiscovery({...discovery,brand:e.target.value,unbranded:false,approved:false,merchantApproved:false})}/></label><label className="flex gap-2 text-xs"><input type="checkbox" checked={discovery.unbranded===true} onChange={e=>setDiscovery({...discovery,unbranded:e.target.checked,brand:e.target.checked?"":discovery.brand,approved:false,merchantApproved:false})}/> Product genuinely has no brand (not merely unknown).</label><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={discovery.approved} onChange={e=>setDiscovery({...discovery,approved:e.target.checked,merchantApproved:e.target.checked&&discovery.merchantApproved})}/>I confirm the exact product identity and actual product/shade photos.</label>{discovery.approved&&<><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={discovery.merchantApproved} onChange={e=>setDiscovery({...discovery,merchantApproved:e.target.checked})}/>Approve new-condition product for merchant feed using verified identifiers or confirmed absence.</label>{discovery.merchantApproved&&(variants.some(v=>v.isActive)?variants.filter(v=>v.isActive).map(v=><div key={v.id} className="grid gap-2 rounded-lg border p-2 sm:grid-cols-2"><p className="text-sm font-semibold sm:col-span-2">{v.name}</p>{(["gtin","mpn"] as const).map(k=><label key={k} className="text-xs">{k.toUpperCase()}<Input maxLength={k==="gtin"?14:70} value={discovery.identifiers[v.id]?.[k]||""} onChange={e=>setDiscovery({...discovery,identifiers:{...discovery.identifiers,[v.id]:{...(discovery.identifiers[v.id]||{gtin:"",mpn:""}),[k]:e.target.value}}})}/></label>)}<label className="flex gap-2 text-xs sm:col-span-2"><input type="checkbox" checked={discovery.identifiers[v.id]?.noIdentifiers===true} onChange={e=>setDiscovery({...discovery,identifiers:{...discovery.identifiers,[v.id]:{...(discovery.identifiers[v.id]||{gtin:"",mpn:""}),noIdentifiers:e.target.checked}}})}/>Manufacturer assigned neither GTIN nor MPN to this shade (not merely unknown).</label></div>):<div className="grid gap-2 sm:grid-cols-2">{(["gtin","mpn"] as const).map(k=><label key={k} className="text-xs">{k.toUpperCase()}<Input maxLength={k==="gtin"?14:70} value={discovery.base[k]} onChange={e=>setDiscovery({...discovery,base:{...discovery.base,[k]:e.target.value}})}/></label>)}<label className="flex gap-2 text-xs sm:col-span-2"><input type="checkbox" checked={discovery.base.noIdentifiers===true} onChange={e=>setDiscovery({...discovery,base:{...discovery.base,noIdentifiers:e.target.checked}})}/>Manufacturer assigned neither GTIN nor MPN to this product (not merely unknown).</label></div>)}</>}</fieldset>}
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm text-[#2D2A2B]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm text-[#2D2A2B]">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              />
              Featured
            </label>
          </div>
        </div>

        {error && <p className="text-sm text-[#C45C5C]">{error}</p>}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" data-stay="true" disabled={saving||!version}>{saving?"Saving...":"Save & stay"}</Button>
          <Button type="submit" disabled={saving||!version}>
            {saving ? "Saving..." : "Save & return"}
          </Button>
          <Link href={back}>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
        </div>
      </form>
      {version&&<VariantManager productId={id} version={version} variants={variants}/>}
    </div>
  );
}
