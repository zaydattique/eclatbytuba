import {prisma} from "@eclat/db";
import {requirePage} from "@/lib/access";
import Link from "next/link";
import { Badge } from "@eclat/ui";
import { getDashboardStats } from "@/lib/data";

const statusVariant: Record<string, "warning" | "default" | "secondary" | "success"> = {
  PENDING: "warning",
  CONFIRMED: "default",
  SHIPPED: "secondary",
  DELIVERED: "success",
};

export default async function AdminDashboard() {await requirePage("/");
  const [stats,pendingEmails,failedEmails,oldestEmail]=await Promise.all([getDashboardStats(),prisma.emailJob.count({where:{status:{in:["PENDING","SENDING"]}}}),prisma.emailJob.count({where:{status:"FAILED"}}),prisma.emailJob.findFirst({where:{status:{in:["PENDING","SENDING"]}},orderBy:{createdAt:"asc"},select:{createdAt:true}})]);
  const age=oldestEmail?Math.max(0,Math.floor((Date.now()-oldestEmail.createdAt.getTime())/60000)):0;

  const cardStyle = {
    boxShadow:
      "0 4px 20px rgba(196, 92, 122, 0.08), 0 1px 3px rgba(196, 92, 122, 0.04)",
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-[#2D2A2B]">Dashboard</h1>
      <p className="mt-1 text-sm text-[#6B5E62]">
        Welcome back.{" "}
        <Link href="/analytics" className="text-[#C45C7A] hover:underline">
          Full analytics →
        </Link>
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: "Total Orders", value: String(stats.totalOrders) },
          { label: "Collected COD (net of refunds)", value: `PKR ${Number(stats.revenue).toLocaleString("en-PK")}` },
          { label: "Booked order value", value: `PKR ${stats.booked.toLocaleString("en-PK")}` },
          { label: "COD not collected", value: `PKR ${stats.pendingCod.toLocaleString("en-PK")}` },
          { label: "Orders awaiting review", value: String(stats.awaitingReview) },
          { label: "Products", value: String(stats.products) },
          { label: "Customers", value: String(stats.customers) },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-[24px] border border-[#F0D6E0] bg-white p-6"
            style={cardStyle}
          >
            <p className="text-sm font-medium text-[#6B5E62]">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#2D2A2B]">{stat.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-4 rounded-xl border bg-white p-4"><h2 className="font-semibold">Transactional email queue</h2><div className="mt-2 flex flex-wrap gap-5 text-sm"><span>Waiting: <strong>{pendingEmails}</strong></span><span>Failed: <strong>{failedEmails}</strong></span><span>Oldest waiting: <strong>{age} min</strong></span></div>{(failedEmails>0||age>=10)&&<p role="status" className="mt-2 text-sm text-red-700">Review email jobs in Orders. Do not resend an unknown SMTP outcome without checking the mailbox/provider.</p>}<p className="mt-2 text-xs text-gray-600">SENT means provider acceptance, not confirmed inbox delivery.</p></section><p className="mt-3 text-sm text-[#6B5E62]">Booked value includes open unpaid and paid orders; collected COD counts delivered, paid orders only. Cancelled and refunded orders are excluded.</p><div className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#2D2A2B]">Recent Orders</h2>
          <Link href="/orders" className="text-sm text-[#6B5E62] hover:text-[#C45C7A]">
            View all →
          </Link>
        </div>
        <div
          className="mt-4 overflow-x-auto rounded-[24px] border border-[#F0D6E0] bg-white"
          style={cardStyle}
        >
          <table className="min-w-full divide-y divide-[#F0D6E0]">
            <thead className="bg-[#FFF0F5]">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                  Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#6B5E62]">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0D6E0]">
              {stats.recentOrders.map((order: any) => (
                <tr key={order.id} className="hover:bg-[#FFF0F5]/60">
                  <td className="min-w-[180px] break-all px-4 py-4 text-sm font-medium">
                    <Link
                      href={`/orders/${order.id}`}
                      className="text-[#2D2A2B] hover:text-[#C45C7A]"
                    >
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-[#6B5E62]">
                    {order.email}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-[#2D2A2B]">
                    PKR {Number(order.total).toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm">
                    <Badge variant={statusVariant[order.status] || "default"}>
                      {order.status}
                    </Badge><p className="mt-1 text-xs">COD: {order.paymentStatus==="PENDING"?"Not collected":order.paymentStatus==="PAID"?"Collected":order.paymentStatus}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
