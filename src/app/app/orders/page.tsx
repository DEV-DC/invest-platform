import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { inr, num } from "@/lib/format";
import { STATUS } from "@/lib/status";



export default async function Orders() {
  const user = await requireUser();
  const orders = await db.order.findMany({ where: { userId: user.id }, include: { security: true }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="bg-bg min-h-dvh">
      <h1 className="px-5 pt-6 pb-3 text-3xl font-extrabold">Orders</h1>
      <ul className="px-5">
        {orders.length === 0 && <li className="py-10 text-center text-muted">No orders yet.</li>}
        {orders.map((o) => (
          <li key={o.id}>
            <Link href={`/app/orders/${o.id}`} className="flex justify-between gap-3 py-3.5 border-b border-line">
              <span><span className="block font-semibold">{o.security.name}</span><span className="text-xs text-muted">{o.number} · {o.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></span>
              <span className="text-right flex flex-col items-end gap-1"><span className="font-semibold num">{inr(num(o.amount) + num(o.charges))}</span><span className={`chip ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
