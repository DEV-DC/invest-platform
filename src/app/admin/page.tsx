import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { inr, num } from "@/lib/format";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const sp = await searchParams;
  await requireStaff("dashboard.read");
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [orders, waiting, unpaid, investors, kycPending, team, byType] = await Promise.all([
    db.order.findMany({ where: { createdAt: { gte: monthStart }, status: { in: ["PAID", "TRANSFER_PENDING", "CREDITED"] } }, select: { amount: true, rate: true, costRate: true, qty: true, createdAt: true } }),
    db.order.count({ where: { status: { in: ["PAID", "TRANSFER_PENDING"] } } }),
    db.order.count({ where: { status: "CREATED", createdAt: { gte: monthStart } } }),
    db.user.count({ where: { kind: "INVESTOR", createdAt: { gte: monthStart } } }),
    db.user.count({ where: { kind: "INVESTOR", kycStatus: "PENDING" } }),
    db.user.findMany({ where: { kind: "STAFF", active: true }, select: { id: true, name: true, reports: { select: { id: true } } } }),
    db.order.groupBy({ by: ["securityId"], where: { createdAt: { gte: monthStart }, status: { not: "CANCELLED" } }, _sum: { amount: true } }),
  ]);
  // Revenue = spread between the price we sold at and our cost (buy-back price) at order time.
  const revenue = orders.reduce((a, o) => a + (o.costRate != null ? (num(o.rate) - num(o.costRate)) * num(o.qty) : 0), 0);
  const volume = orders.reduce((a, o) => a + num(o.amount), 0);
  const days = new Date().getDate();
  const daily = Array.from({ length: days }, (_, i) => orders.filter((o) => o.createdAt.getDate() === i + 1).reduce((a, o) => a + num(o.amount), 0));
  const max = Math.max(1, ...daily);
  const partnersByRm = await Promise.all(team.map(async (t) => ({
    name: t.name,
    partners: await db.user.count({ where: { kind: "PARTNER", managerId: t.id } }),
    volume: num((await db.order.aggregate({ where: { createdAt: { gte: monthStart }, status: { not: "CANCELLED" }, partner: { managerId: t.id } }, _sum: { amount: true } }))._sum.amount),
  })));
  const kpis = [
    { label: "Order value this month", value: inr(volume), href: "/admin/r/orders" },
    { label: "Spread revenue this month", value: inr(revenue), href: "/admin/r/orders" },
    { label: "Transfers waiting", value: String(waiting), href: "/admin/settlements", warn: waiting > 0 },
    { label: "Unpaid orders", value: String(unpaid), href: "/admin/r/orders" },
    { label: "New investors", value: String(investors), href: "/admin/r/investors" },
    { label: "KYC to review", value: String(kycPending), href: "/admin/r/investors?q=" },
  ];
  return (
    <div className="flex flex-col gap-6">
      {sp.denied && <p role="alert" className="rounded-lg bg-surface border border-line px-4 py-2.5 text-sm">Your role doesn’t have access to that page ({sp.denied}).</p>}
      <div><h1 className="text-3xl font-extrabold">Dashboard</h1><p className="text-muted">{waiting ? `${waiting} paid orders are waiting for demat transfer.` : "No transfers waiting."}</p></div>
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 2xl:grid-cols-6">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className={`rounded-card p-4 ${k.warn ? "bg-[color-mix(in_srgb,var(--accent)_22%,white)]" : "bg-bg"}`}>
            <div className="text-sm text-muted">{k.label}</div>
            <div className="font-display font-extrabold text-2xl num">{k.value}</div>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        <div className="flex-[3_1_420px] card p-5 flex flex-col gap-3">
          <h2 className="font-bold">Daily order value, this month</h2>
          <div className="flex items-end gap-1.5 h-44 border-b border-line">
            {daily.map((v, i) => <div key={i} title={`${i + 1}: ${inr(v)}`} className={`flex-1 rounded-t ${i === days - 1 ? "bg-accent" : "bg-primary"}`} style={{ height: `${Math.max(2, (v / max) * 100)}%` }} />)}
          </div>
          <div className="flex justify-between text-xs text-muted"><span>1</span><span>{days}</span></div>
        </div>
        <div className="flex-[2_1_300px] card p-5 flex flex-col gap-3">
          <h2 className="font-bold">Top products this month</h2>
          <TopProducts rows={byType} />
        </div>
      </div>
      <div className="card p-5 flex flex-col gap-3">
        <h2 className="font-bold">Team: partners and volume this month</h2>
        <div className="overflow-x-auto">
          <table className="tbl min-w-[520px]">
            <thead><tr><th>Team member</th><th className="text-right">Partners</th><th className="text-right">Partner order value</th></tr></thead>
            <tbody>{partnersByRm.map((t) => <tr key={t.name}><td>{t.name}</td><td className="text-right">{t.partners}</td><td className="text-right num">{inr(t.volume)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

async function TopProducts({ rows }: { rows: { securityId: string; _sum: { amount: unknown } }[] }) {
  const top = rows.map((r) => ({ id: r.securityId, v: num(r._sum.amount as number) })).sort((a, b) => b.v - a.v).slice(0, 5);
  const names = Object.fromEntries((await db.security.findMany({ where: { id: { in: top.map((t) => t.id) } }, select: { id: true, name: true } })).map((s) => [s.id, s.name]));
  const max = Math.max(1, ...top.map((t) => t.v));
  if (!top.length) return <p className="text-muted text-sm">No orders yet this month.</p>;
  return (
    <div className="flex flex-col gap-3 text-sm">
      {top.map((t) => (
        <div key={t.id}>
          <div className="flex justify-between gap-2"><span className="truncate">{names[t.id]}</span><b className="num">{inr(t.v)}</b></div>
          <div className="h-2 bg-surface rounded mt-1.5"><div className="h-2 bg-primary rounded" style={{ width: `${(t.v / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
