import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff, can } from "@/lib/auth";
import { inr, num } from "@/lib/format";
import { creditOrder } from "../actions";

export default async function Settlements() {
  const user = await requireStaff("settlements.read");
  const orders = await db.order.findMany({ where: { status: { in: ["PAID", "TRANSFER_PENDING"] } }, include: { user: true, security: true, partner: true }, orderBy: { createdAt: "asc" } });
  const writable = can(user, "settlements.write");
  const hours = (d: Date) => Math.round((Date.now() - d.getTime()) / 3_600_000);
  return (
    <div className="flex flex-col gap-5">
      <div><h1 className="text-3xl font-extrabold">Demat transfers</h1><p className="text-muted">Paid orders waiting for shares or units to reach the investor. Oldest first.</p></div>
      <div className="card overflow-x-auto">
        <table className="tbl min-w-[900px]">
          <thead><tr><th>Order</th><th>Investor</th><th>Demat</th><th>Product</th><th className="text-right">Qty</th><th className="text-right">Paid</th><th>Waiting</th><th>DIS no. and action</th></tr></thead>
          <tbody>
            {orders.length === 0 && <tr><td colSpan={8} className="text-center text-muted py-10">All caught up. Nothing waiting.</td></tr>}
            {orders.map((o) => {
              const h = hours(o.updatedAt);
              return (
                <tr key={o.id}>
                  <td><Link href={`/admin/r/orders/${o.id}`} className="text-primary font-semibold">{o.number}</Link></td>
                  <td>{o.user.name}{o.partner && <span className="block text-xs text-muted">via {o.partner.name}</span>}</td>
                  <td className="text-sm">{o.user.dematId ?? <span className="text-loss">Missing</span>}</td>
                  <td>{o.security.name}</td>
                  <td className="text-right num">{num(o.qty).toLocaleString("en-IN")}</td>
                  <td className="text-right num">{inr(num(o.amount) + num(o.charges))}</td>
                  <td><span className={`font-semibold ${h > 48 ? "text-loss" : h > 24 ? "text-[#9A6A12]" : ""}`}>{h} h</span></td>
                  <td>
                    {writable ? (
                      <form action={creditOrder.bind(null, o.id)} className="flex gap-2">
                        <input name="dis" placeholder="DIS / ref no." aria-label={`DIS number for ${o.number}`} className="input h-10 w-36" />
                        <button className="btn-primary h-10 px-3 text-sm">Mark credited</button>
                      </form>
                    ) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
