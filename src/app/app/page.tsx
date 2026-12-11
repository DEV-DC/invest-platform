import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { inr, num, pct, tone } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { logout } from "../login/actions";

const TYPE_LABEL: Record<string, string> = { UNLISTED: "Unlisted", MUTUAL_FUND: "Mutual funds", LISTED: "Stocks", BASKET: "Baskets" };
const TYPE_COLOR: Record<string, string> = { UNLISTED: "var(--gain)", MUTUAL_FUND: "var(--accent)", LISTED: "#9DB4EA", BASKET: "#C9A7E8" };

export default async function AppHome() {
  const user = await requireUser();
  const [holdings, pending] = await Promise.all([
    db.holding.findMany({ where: { userId: user.id }, include: { security: true } }),
    db.order.findMany({ where: { userId: user.id, status: { in: ["CREATED", "TRANSFER_PENDING", "PAID"] } }, include: { security: true }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);
  const rows = holdings.map((h) => {
    const value = num(h.qty) * num(h.security.price);
    const cost = num(h.qty) * num(h.avgCost);
    return { h, value, cost, gain: value - cost, gainPct: cost ? ((value - cost) / cost) * 100 : 0 };
  });
  const total = rows.reduce((a, r) => a + r.value, 0);
  const cost = rows.reduce((a, r) => a + r.cost, 0);
  const byType = Object.entries(rows.reduce<Record<string, number>>((a, r) => ((a[r.h.security.type] = (a[r.h.security.type] ?? 0) + r.value), a), {}));
  const hour = new Date().getHours();

  return (
    <>
      <header className="bg-primary-dark text-white px-5 pt-6 pb-7 rounded-b-3xl flex flex-col gap-5">
        <div className="flex justify-between items-center">
          <div><div className="text-sm text-white/70">{hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}</div><div className="font-display font-bold text-xl">{user.name}</div></div>
          <form action={logout}><button aria-label="Log out" className="w-11 h-11 rounded-full border border-white/25 flex items-center justify-center"><Icon name="logout" /></button></form>
        </div>
        <div>
          <div className="text-sm text-white/70">Total portfolio</div>
          <div className="font-display font-extrabold text-4xl num">{inr(total)}</div>
          <div className="text-sm text-[#8FE0B9] mt-1">{total ? `${total - cost >= 0 ? "+" : "−"}${inr(Math.abs(total - cost))} overall · ${pct(cost ? ((total - cost) / cost) * 100 : 0)}` : "Start with as little as ₹500 in a fund"}</div>
        </div>
        {total > 0 && (
          <>
            <div className="flex h-2 rounded overflow-hidden">{byType.map(([t, v]) => <div key={t} style={{ width: `${(v / total) * 100}%`, background: TYPE_COLOR[t] }} />)}</div>
            <div className="flex flex-wrap gap-x-4 text-xs text-white/75">{byType.map(([t, v]) => <span key={t}>{TYPE_LABEL[t]} {Math.round((v / total) * 100)}%</span>)}</div>
          </>
        )}
      </header>

      {user.kycStatus !== "VERIFIED" && (
        <div className="mx-5 mt-4 rounded-card bg-[color-mix(in_srgb,var(--accent)_20%,white)] p-4 flex gap-3 items-center">
          <span className="text-sm flex-1"><b>Finish your KYC</b><br />PAN, Aadhaar, bank and demat. Takes about 5 minutes.</span>
          <span className="chip bg-bg">{user.kycStatus === "PENDING" ? "In review" : "To do"}</span>
        </div>
      )}

      <div className="px-5 pt-4 grid grid-cols-4 gap-2.5">
        {[
          { href: "/app/markets?tab=unlisted", label: "Unlisted", icon: "building" },
          { href: "/app/markets?tab=stocks", label: "Stocks", icon: "chart" },
          { href: "/app/markets?tab=funds", label: "Start SIP", icon: "clock" },
          { href: "/app/orders", label: "Orders", icon: "card" },
        ].map((q) => (
          <Link key={q.label} href={q.href} className="flex flex-col items-center gap-1.5 text-xs">
            <span className="w-13 h-13 rounded-2xl bg-bg flex items-center justify-center text-primary"><Icon name={q.icon} size={22} /></span>{q.label}
          </Link>
        ))}
      </div>

      {pending.map((o) => (
        <Link key={o.id} href={`/app/orders/${o.id}`} className="mx-5 mt-4 rounded-card bg-bg p-3.5 flex gap-3 items-center">
          <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" />
          <span className="text-sm flex-1"><b>{o.security.name}, {num(o.qty).toLocaleString("en-IN")}</b><br />{o.status === "CREATED" ? "Waiting for payment" : "Transfer to your demat in progress"}</span>
          <span className="text-sm font-semibold text-primary">{o.status === "CREATED" ? "Pay" : "Track"}</span>
        </Link>
      ))}

      <div className="px-5 pt-5 pb-2 flex justify-between items-baseline"><h2 className="font-bold text-lg">Your holdings</h2></div>
      <div className="mx-5 bg-bg rounded-card px-4">
        {rows.length === 0 && <p className="py-6 text-center text-muted">Nothing here yet. <Link href="/app/markets" className="text-primary font-semibold">Explore investments</Link></p>}
        {rows.map((r) => (
          <Link key={r.h.id} href={`/app/s/${r.h.security.slug}`} className="flex justify-between py-3 border-b border-line last:border-0">
            <span><span className="block font-semibold">{r.h.security.name}</span><span className="text-xs text-muted">{TYPE_LABEL[r.h.security.type]} · {num(r.h.qty).toLocaleString("en-IN")} units</span></span>
            <span className="text-right"><span className="block font-semibold num">{inr(r.value)}</span><span className={`text-xs ${tone(r.gain)}`}>{pct(r.gainPct)}</span></span>
          </Link>
        ))}
      </div>
    </>
  );
}
