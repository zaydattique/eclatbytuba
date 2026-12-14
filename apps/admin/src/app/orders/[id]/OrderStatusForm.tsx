"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@eclat/ui";

const transitions:Record<string,string[]>={PENDING:["CONFIRMED","CANCELLED"],CONFIRMED:["PROCESSING","CANCELLED"],PROCESSING:["SHIPPED","CANCELLED"],SHIPPED:["DELIVERED"],DELIVERED:[],CANCELLED:[],REFUNDED:[]};

export function OrderStatusForm({
  orderId,
  currentStatus,
  initialNotes,
  initialTracking,
  paymentStatus,
}: {
  orderId: string;
  currentStatus: string;
  initialNotes?: string | null;
  initialTracking?: string | null;
  paymentStatus:string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [notes, setNotes] = useState(initialNotes || "");
  const [trackingNumber, setTrackingNumber] = useState(initialTracking || "");
  const [loading, setLoading] = useState(false);
  const [collected,setCollected]=useState(false);
  const [settlementReference,setSettlementReference]=useState("");
  const [error,setError]=useState('');

  const handleUpdate = async () => {
    setError('');
    if(status==='CANCELLED'&&currentStatus!=='CANCELLED'&&!window.confirm('Cancel this order and release its reserved stock?'))return;
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          notes: notes || null,
          ...(trackingNumber.trim()&&trackingNumber.trim()!==(initialTracking||"").trim()?{trackingNumber:trackingNumber.trim()}:{}),
          settlementReference:collected?settlementReference:undefined,
          markCollected:collected&&status==='DELIVERED',
        }),
      });
      if(!res.ok){const d=await res.json();throw new Error(d.error||"Failed to update");}
      router.refresh();
    } catch (e) {
      setError(e instanceof Error?e.message:"Failed to update");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-3 space-y-3">
      <select
        className="w-full rounded-[12px] border border-[#F0D6E0] px-3 py-2 text-sm text-[#2D2A2B] focus:outline-none focus:ring-2 focus:ring-[#C45C7A]/40"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
      >
        {[currentStatus,...(transitions[currentStatus]||[])].map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <div>
        <label className="mb-1 block text-xs text-[#6B5E62]">Tracking number</label>
        <Input
          value={trackingNumber}
          onChange={(e) => setTrackingNumber(e.target.value)}
          placeholder="e.g. TCS123456"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-[#6B5E62]">Internal notes</label>
        <textarea
          className="w-full rounded-[12px] border border-[#F0D6E0] px-3 py-2 text-sm text-[#2D2A2B] focus:outline-none focus:ring-2 focus:ring-[#C45C7A]/40"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Refund note, customer request…"
        />
      </div>
      {status==="DELIVERED"&&paymentStatus==="PENDING"&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={collected} onChange={e=>setCollected(e.target.checked)}/>Actual full COD amount received from courier (not merely marked delivered)</label>}{status==="DELIVERED"&&paymentStatus==="PENDING"&&collected&&<label className="block text-sm">Courier remittance reference<Input value={settlementReference} maxLength={100} onChange={e=>setSettlementReference(e.target.value)} placeholder="Actual settlement reference"/></label>}
      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
      <Button onClick={handleUpdate} disabled={loading||(collected&&settlementReference.trim().length<3)} className="w-full">
        {loading ? "Updating..." : "Update order"}
      </Button>
    </div>
  );
}
