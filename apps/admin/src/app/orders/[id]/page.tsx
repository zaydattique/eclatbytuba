import {requirePage} from "@/lib/access";
import {ReturnForm} from "./ReturnForm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Badge } from "@eclat/ui";
import {prisma} from "@eclat/db";
import { getOrderById } from "@/lib/data";
import {EmailRetry} from "./EmailRetry";
import { OrderStatusForm } from "./OrderStatusForm";

interface Props {
  params: Promise<{ id: string }>;
}

const statusVariant: Record<
  string,
  "warning" | "default" | "secondary" | "success" | "danger"
> = {
  PENDING: "warning",
  CONFIRMED: "default",
  PROCESSING: "secondary",
  SHIPPED: "secondary",
  DELIVERED: "success",
  CANCELLED: "danger",
  REFUNDED: "danger",
};

const cardClass = "rounded-[24px] border border-[#F0D6E0] bg-white p-6";
const cardStyle = {
  boxShadow:
    "0 4px 20px rgba(196, 92, 122, 0.08), 0 1px 3px rgba(196, 92, 122, 0.04)",
};

export default async function OrderDetailPage({ params }: Props) {await requirePage("/orders");
  const order = await getOrderById((await params).id);
  if (!order) {
    notFound();
  }

  const jobs=await prisma.emailJob.findMany({where:{orderId:order.id},select:{id:true,kind:true,status:true,attempts:true,sentAt:true,lastError:true},orderBy:{createdAt:"asc"}});
  const marketingJobs=await prisma.marketingJob.findMany({where:{orderId:order.id},select:{status:true,attempts:true,sentAt:true,lastError:true,eventName:true}});
  const returnCase=await prisma.returnCase.findUnique({where:{orderId:order.id}});
  const timeline=await prisma.adminAudit.findMany({where:{target:order.id,action:"ORDER_UPDATE"},orderBy:{createdAt:"desc"},take:50});
  const o = order as any;
  const addr = o.shippingAddress || {};
  const badgeVariant = statusVariant[o.status] || "default";

  return (
    <div>
      <Link
        href="/orders"
        className="text-sm text-[#6B5E62] hover:text-[#C45C7A]"
      >
        Back to orders
      </Link>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#2D2A2B]">
            {o.orderNumber}
          </h1>
          <p className="mt-1 text-sm text-[#6B5E62]">
            {o.createdAt
              ? new Date(o.createdAt).toLocaleString("en-PK",{timeZone:"Asia/Karachi"})+" PKT"
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2"><Badge variant={badgeVariant}>{o.status}</Badge><Link href={"/orders/"+o.id+"/packing"} className="rounded-xl border bg-white px-3 py-2 text-sm font-semibold">Packing slip</Link></div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className={cardClass} style={cardStyle}>
            <h2 className="font-medium text-[#2D2A2B]">Items</h2>
            <div className="mt-4 space-y-3">
              {(o.items || []).map((item: any) => (
                <div
                  key={item.id}
                  className="flex justify-between text-sm text-[#2D2A2B]"
                >
                  <span>
                    {item.name} x {item.quantity}<span className="block text-xs text-[#6B5E62]">{item.sku?`SKU: ${item.sku} · `:""}PKR {Number(item.price).toLocaleString()} each</span>
                  </span>
                  <span>PKR {Number(item.total).toLocaleString()}</span>
                </div>
              ))}
              <p className="text-sm">Subtotal: PKR {Number(o.subtotal).toLocaleString()} · Shipping: PKR {Number(o.shippingCost).toLocaleString()}</p>
              <div className="flex justify-between border-t border-[#F0D6E0] pt-3 font-medium text-[#2D2A2B]">
                <span>Total</span>
                <span>PKR {Number(o.total).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className={cardClass}><h2 className="font-medium">Order timeline</h2><p className="mt-2 text-sm">Order received · {o.createdAt.toLocaleString("en-PK",{timeZone:"Asia/Karachi"})} PKT</p>{timeline.map(e=><div key={e.id} className="mt-2 border-t pt-2 text-sm"><p>{String((e.detail as any)?.from)} → {String((e.detail as any)?.to)}</p>{(e.detail as any)?.trackingChanged&&<p>Tracking updated: {String((e.detail as any)?.trackingBefore||"none")} → {String((e.detail as any)?.trackingAfter||"none")}</p>}{(e.detail as any)?.settlementReference&&<p>COD settlement: {String((e.detail as any)?.settlementReference)}</p>}<p className="text-xs">{e.createdAt.toLocaleString("en-PK",{timeZone:"Asia/Karachi"})} PKT</p></div>)}</div><div className={cardClass} style={cardStyle}>
            <h2 className="font-medium text-[#2D2A2B]">Payment</h2>
            <div className="mt-4 space-y-2 text-sm">
              {(o.payments || []).map((p: any) => (
                <div key={p.id} className="flex justify-between gap-2">
                  <span className="capitalize text-[#2D2A2B]">
                    {(p.method || "").replace(/_/g, " ")}
                  </span>
                  <span className="flex items-center gap-2 text-[#2D2A2B]">
                    PKR {Number(p.amount).toLocaleString()}{" "}
                    <Badge
                      variant={p.status === "PAID" ? "success" : "warning"}
                    >
                      {p.status}
                    </Badge>
                  </span>
                {p.transactionId&&<span className="text-xs break-all">Ref: {p.transactionId}</span>}</div>
              ))}
            </div>
          </div>

          {(o.trackingNumber || o.notes) && (
            <div className={cardClass} style={cardStyle}>
              <h2 className="font-medium text-[#2D2A2B]">Fulfillment</h2>
              <div className="mt-3 space-y-1 text-sm text-[#6B5E62]">
                {o.trackingNumber && (
                  <p>
                    Tracking:{" "}
                    <span className="text-[#2D2A2B]">{o.trackingNumber}</span>
                  </p>
                )}
                {o.notes && (
                  <p className="whitespace-pre-wrap">{o.notes}</p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className={cardClass}><h2 className="font-medium">Transactional emails</h2><p className="mt-2 text-xs text-[#6B5E62]">SENT means accepted by provider, not confirmed inbox delivery.</p>{jobs.length?jobs.map(j=><div key={j.id} className="mt-3 border-t pt-2 text-sm"><p>{j.kind==="CUSTOMER_CONFIRMATION"?"Customer confirmation":j.kind==="MERCHANT_NOTIFICATION"?"Merchant notification":j.kind.replaceAll("_"," ").toLowerCase()}</p><p>{j.status} · {j.attempts} attempts</p>{j.sentAt&&<p>{j.sentAt.toLocaleString("en-PK",{timeZone:"Asia/Karachi"})+" PKT"}</p>}{j.lastError&&<p>{j.lastError}</p>}{j.status==="FAILED"&&j.lastError&&!j.lastError.includes("outcome unknown")&&<EmailRetry id={j.id}/>}</div>):<p className="mt-2 text-sm">No queued emails.</p>}</div>
          <div className={cardClass}><h2 className="font-medium">Marketing attribution</h2>{o.attribution&&<pre className="mt-2 whitespace-pre-wrap break-all text-xs">{JSON.stringify({first:o.attribution.first,last:o.attribution.last},null,2)}</pre>}{marketingJobs.map(j=><p key={j.eventName} className="mt-2 text-sm">{j.eventName}: {j.status} · {j.attempts} attempts {j.lastError||""}</p>)}</div><div className={cardClass} style={cardStyle}>
            <h2 className="font-medium text-[#2D2A2B]">Customer</h2>
            <div className="mt-3 space-y-1 text-sm text-[#6B5E62]">
              <p>{addr.fullName || "-"}</p>
              <p>{o.email}</p>
              <p>{o.phone || "-"}</p>
              {addr.alternatePhone&&<p>Alternate: {addr.alternatePhone}</p>}
            </div>
          </div>

          <div className={cardClass} style={cardStyle}>
            <h2 className="font-medium text-[#2D2A2B]">Shipping Address</h2>
            <div className="mt-3 space-y-1 text-sm text-[#6B5E62]">
              <p>{addr.line1}</p>
              {addr.area&&<p>{addr.area}</p>}
              <p>
                {addr.city}
                {addr.postalCode ? `, ${addr.postalCode}` : ""}
              </p>
              {addr.province&&<p>{addr.province}</p>}
              <p>{addr.country || "PK"}</p>
              {addr.landmark&&<p>Landmark: {addr.landmark}</p>}
              {addr.instructions&&<p>Delivery instructions: {addr.instructions}</p>}
              {addr.shippingMethod && (
                <p className="pt-1 capitalize">Method: {addr.shippingMethod}</p>
              )}
            </div>
          </div>

          <div className={cardClass} style={cardStyle}>
            <h2 className="font-medium text-[#2D2A2B]">Update order</h2>
            {(o.status==="DELIVERED"||returnCase)&&<ReturnForm id={o.id} status={returnCase?.status||null}/>}
              <OrderStatusForm key={o.updatedAt.toISOString()}
              paymentStatus={o.paymentStatus}
              orderId={o.id}
              currentStatus={o.status}
              initialNotes={o.notes}
              initialTracking={o.trackingNumber}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
