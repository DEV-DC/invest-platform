import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { inr, num } from "@/lib/format";
import { STATUS } from "@/lib/status";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/Icon";
import { logout } from "../login/actions";

export default async function PartnerHome() {
  const me = await requireUser("PARTNER");
  const s = await getSettings();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [clients, month, unpaidTotal, orders] = await Promise.all([
    db.user.findMany({ where: { partnerId: me.id }, orderBy: { createdAt: "desc" }, include: { holdings: { include: { security: true } } } }),
    db.commission.aggregate({ where: { partnerId: me.id, createdAt: { gte: monthStart } }, _sum: { amount: true } }),
    db.commission.aggregate({ where: { partnerId: me.id, status: { not: "PAID" } }, _sum: { amount: true } }),
    db.order.findMany({ where: { partnerId: me.id }, include: { user: true, security: true }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const aum = clients.reduce((a, c) => a + c.holdings.reduce((b, h) => b + num(h.qty) * num(h.security.price), 0), 0);
  const todo = clients.filter((c) => c.kycStatus !== "VERIFIED");
  const ref = `/login?ref=${me.id.slice(-8)}`;

  return (
    <div className="min-h-dvh bg-surface">
      <header className="bg-bg border-b border-line">
        <div className="mx-auto max-w-[1100px] px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <Logo href="/partner" suffix="Partners" />
          <form action={logout}><button className="btn-ghost h-10 text-sm"><Icon name="logout" size={16} />Log out</button></form>
        </div>
      </header>
      <main className="mx-auto max-w-[1100px] px-4 sm:px-6 py-6 flex flex-col gap-5">
        <div className="flex flex-wrap gap-4">
          <div className="flex-[2_1_320px] bg-primary-dark text-white rounded-3xl p-6 flex flex-col gap-1">
            <span className="text-sm text-white/70">Commission this month</span>
            <span className="font-display font-extrabold text-4xl num">{inr(month._sum.amount)}</span>
            <span className="text-sm text-white/70">Not yet paid out: {inr(unpaidTotal._sum.amount)} · rate {s.trading.partnerCommissionPct}% of order value</span>
          </div>
          <div className="flex-[1_1_160px] bg-bg rounded-3xl p-6"><div className="text-sm text-muted">Clients</div><div className="font-display font-extrabold text-3xl">{clients.length}</div></div>
          <div className="flex-[1_1_160px] bg-bg rounded-3xl p-6"><div className="text-sm text-muted">Client holdings</div><div className="font-display font-extrabold text-3xl num">{inr(aum)}</div></div>
        </div>

        <div className="card p-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted">Your sign-up link for clients:</span>
          <code className="flex-1 text-sm break-all">{ref}</code>
          <Link href={`https://wa.me/?text=${encodeURIComponent(`Invest in pre-IPO shares and mutual funds with ${s.brand.name}: ${ref}`)}`} className="btn-primary h-10 text-sm">Share on WhatsApp</Link>
        </div>

        <div className="flex flex-wrap gap-4">
          <section className="flex-[1_1_380px] card p-5">
            <h2 className="font-bold mb-2">Needs your action</h2>
            {todo.length === 0 && <p className="text-muted text-sm">Nothing pending.</p>}
            {todo.map((c) => (
              <div key={c.id} className="flex justify-between py-2.5 border-b border-line last:border-0 text-sm">
                <span><b>{c.name}</b><span className="block text-muted">{c.mobile}</span></span>
                <span className="chip bg-[color-mix(in_srgb,var(--accent)_22%,white)] text-[#6B4A0C] self-center">KYC {c.kycStatus.replace("_", " ").toLowerCase()}</span>
              </div>
            ))}
          </section>
          <section className="flex-[1_1_380px] card p-5">
            <h2 className="font-bold mb-2">Recent client orders</h2>
            {orders.length === 0 && <p className="text-muted text-sm">No orders yet.</p>}
            {orders.map((o) => (
              <div key={o.id} className="flex justify-between gap-3 py-2.5 border-b border-line last:border-0 text-sm">
                <span><b>{o.user.name}</b><span className="block text-muted">{o.security.name} · {num(o.qty)}</span></span>
                <span className="text-right"><span className="block font-semibold num">{inr(o.amount)}</span><span className={`chip ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span></span>
              </div>
            ))}
          </section>
        </div>
      </main>
    </div>
  );
}
