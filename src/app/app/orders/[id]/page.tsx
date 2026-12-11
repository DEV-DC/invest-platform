import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { inr, num } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { PayPanel } from "./PayPanel";
import { cancelOrder } from "../../actions";

const when = (d?: Date | null) => (d ? d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const [o, s] = await Promise.all([
    db.order.findFirst({ where: { id, userId: user.id }, include: { security: true, payments: { where: { status: "CAPTURED" } }, settlement: true } }),
    getSettings(),
  ]);
  if (!o) notFound();
  const total = num(o.amount) + num(o.charges);
  const isFund = o.security.type === "MUTUAL_FUND";
  const paid = o.payments[0];
  const methods = [
    s.payments.allowUpi && { id: "upi", name: "UPI app", sub: "GPay, PhonePe, Paytm, BHIM" },
    s.payments.allowNetbanking && { id: "netbanking", name: "Netbanking", sub: "All major banks" },
    s.payments.allowNeft && total >= 500000 && { id: "neft", name: "NEFT / RTGS", sub: "For large orders" },
  ].filter(Boolean) as { id: string; name: string; sub: string }[];
  const done = o.status === "CREDITED";
  const steps = [
    { t: "Order placed", sub: `${when(o.createdAt)} · price ${inr(o.rate, 2)} locked`, state: "done" },
    { t: "Payment received", sub: paid ? `${when(paid.createdAt)} · ref ${paid.paymentRef}` : "Waiting for payment", state: paid ? "done" : "now" },
    { t: isFund ? "Units allotted" : "Transfer to your demat", sub: o.settlement?.transferredAt ? when(o.settlement.transferredAt) : paid ? (isFund ? "Usually next working day" : "Usually 1 to 3 working days") : "", state: o.settlement?.transferredAt ? "done" : paid ? "now" : "todo" },
    { t: done ? "Completed" : isFund ? "Units in your folio" : "Shares credited", sub: done ? `${when(o.settlement?.creditedAt)}${o.settlement?.disNumber ? ` · DIS ${o.settlement.disNumber}` : ""}` : "Proof appears here", state: done ? "done" : "todo" },
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      <div className="bg-bg px-3 pt-3 pb-2 flex items-center gap-1">
        <Link href="/app/orders" aria-label="Back" className="w-11 h-11 flex items-center justify-center"><Icon name="back" /></Link>
        <h1 className="text-xl font-extrabold">{o.status === "CREATED" ? "Review and pay" : "Order status"}</h1>
      </div>
      <div className="mx-5 mt-4 bg-bg rounded-card p-4 flex flex-col gap-2.5">
        <div className="flex justify-between"><b>{o.security.name}</b><span className="text-xs text-muted">{o.number}</span></div>
        <div className="flex justify-between text-sm text-muted"><span>{isFund ? `${num(o.qty)} units × ${inr(o.rate, 2)}` : `${num(o.qty)} shares × ${inr(o.rate)}`}</span><span className="num">{inr(o.amount, 2)}</span></div>
        <div className="flex justify-between text-sm text-muted"><span>Stamp duty</span><span className="num">{inr(o.charges)}</span></div>
        <div className="flex justify-between font-bold pt-2.5 border-t border-line"><span>Total</span><span className="num">{inr(total, 2)}</span></div>
      </div>

      {o.status === "CREATED" ? (
        <>
          {o.lockedUntil && <div className="mx-5 mt-3 rounded-xl bg-[color-mix(in_srgb,var(--accent)_20%,white)] px-4 py-2.5 text-sm flex justify-between"><span>Price locked until</span><b>{o.lockedUntil.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</b></div>}
          <PayPanel orderId={o.id} total={inr(total, 2)} methods={methods} bank={user.bankAccount ? `account ending ${user.bankAccount.slice(-4)}` : ""} />
          <form action={cancelOrder.bind(null, o.id)} className="px-5 pb-4 text-center"><button className="text-sm text-muted underline">Cancel order</button></form>
        </>
      ) : (
        <div className="mx-5 mt-3 bg-bg rounded-card p-4">
          {steps.map((st, i) => (
            <div key={i} className="flex gap-3.5">
              <div className="flex flex-col items-center">
                <span className={`w-5.5 h-5.5 rounded-full shrink-0 flex items-center justify-center text-white ${st.state === "done" ? "bg-gain" : st.state === "now" ? "bg-accent" : "border-2 border-line"}`}>{st.state === "done" && <Icon name="check" size={13} />}</span>
                {i < steps.length - 1 && <span className={`w-0.5 flex-1 min-h-5 ${st.state === "done" ? "bg-gain" : "bg-line"}`} />}
              </div>
              <div className="pb-5"><div className={`font-semibold ${st.state === "todo" ? "text-muted" : ""}`}>{st.t}</div><div className="text-sm text-muted">{st.sub}</div></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
