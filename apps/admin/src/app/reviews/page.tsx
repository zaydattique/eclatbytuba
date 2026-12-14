"use client";

import { useEffect, useState } from "react";
import { Badge, Button } from "@eclat/ui";

type Review = {
  id: string;
  productId: string;
  orderId: string;
  authorEmail: string;
  authorName?: string | null;
  rating: number;
  title?: string | null;
  body?: string | null;
  isApproved: boolean;
  createdAt: string;
  product?: { name: string };
};

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,setError]=useState("");
  const [delivery,setDelivery]=useState<{status:string;count:number}[]>([]);
  const [filter,setFilter]=useState("all");
  const [reasons,setReasons]=useState<Record<string,string>>({});
  const [busy,setBusy]=useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reviews`);
      const data = await res.json();
      if(!res.ok)throw Error("Unable to load reviews.");
      setReviews(data.reviews || []);setDelivery(data.delivery||[]);
    } catch {setError("Unable to load reviews.");} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (id: string, isApproved: boolean) => {
    setBusy(id);setError("");
    try{const res=await fetch("/api/reviews",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,isApproved,reason:isApproved?undefined:reasons[id]})});if(!res.ok)throw Error("Moderation failed");await load();}catch{setError("Unable to save moderation. Please try again.");}finally{setBusy("");}
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-[#2D2A2B]">Reviews</h1>
      <p className="mt-1 text-sm text-[#6B5E62]">
        Delivered purchase → customer requests email verification on the product page → verified submission enters this queue → staff moderation. Approve genuine positive and negative feedback equally. Hide only for spam, privacy or abuse.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">{["all","pending","approved"].map(f=><button type="button" key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)} className={"rounded-lg border px-3 py-2 text-sm "+(filter===f?"bg-[#FFF0F5] font-semibold":"bg-white")}>{f==="all"?"All":f==="pending"?"Pending":"Approved"} ({reviews.filter(r=>f==="all"||(f==="approved"?r.isApproved:!r.isApproved)).length})</button>)}</div>
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3 text-xs"><strong>Verification emails (last 24h)</strong>{["PENDING","SENDING","SENT","FAILED","EXPIRED","USED"].map(status=><span key={status} className="rounded-lg border px-2 py-1">{status.toLowerCase()}: {delivery.find(x=>x.status===status)?.count||0}</span>)}<button type="button" onClick={load} className="underline font-semibold">Refresh</button></div>
      {error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {loading ? (
        <p className="mt-8 text-sm text-[#6B5E62]">Loading…</p>
      ) : reviews.filter(r=>filter==="all"||(filter==="approved"?r.isApproved:!r.isApproved)).length === 0 ? (
        <p className="mt-8 text-sm text-[#6B5E62]">{reviews.length?"No reviews in this filter.":"No verified submissions yet. Customers can request a code from their purchased product page after delivery."}</p>
      ) : (
        <div className="mt-8 space-y-4">
          {reviews.filter(r=>filter==="all"||(filter==="approved"?r.isApproved:!r.isApproved)).map((r) => (
            <div
              key={r.id}
              className="rounded-[20px] border border-[#F0D6E0] bg-white p-4"
              style={{
                boxShadow:
                  "0 4px 20px rgba(196, 92, 122, 0.08), 0 1px 3px rgba(196, 92, 122, 0.04)",
              }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[#F5A623]">{"★".repeat(r.rating)}</span>
                <Badge variant={r.isApproved ? "success" : "warning"}>
                  {r.isApproved ? "Approved" : "Pending"}
                </Badge>
              </div>
              <p className="mt-2 text-sm font-medium text-[#2D2A2B]">
                {r.title || "(no title)"}
              </p>
              <p className="text-sm text-[#6B5E62]">{r.body}</p>
              <p className="mt-2 text-xs text-[#6B5E62]">
                {r.authorName||"Customer"} · {r.product?.name||r.productId} · {r.authorEmail} · order {r.orderId}
              </p>
              <div className="mt-3 flex gap-2">
                {!r.isApproved && (
                  <Button size="sm" disabled={!!busy} onClick={() => moderate(r.id, true)}>
                    Approve
                  </Button>
                )}
                {r.isApproved && (<><select aria-label="Reason for hiding" className="rounded-lg border p-2 text-sm" value={reasons[r.id]||""} onChange={e=>setReasons({...reasons,[r.id]:e.target.value})}><option value="">Select reason</option>{["Spam or duplicate","Personal information","Abusive or unrelated content"].map(r=><option key={r}>{r}</option>)}</select>
                  <Button disabled={!!busy||!reasons[r.id]}
                    size="sm"
                    variant="outline"
                    onClick={() => moderate(r.id, false)}
                  >
                    Hide
                  </Button></>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
