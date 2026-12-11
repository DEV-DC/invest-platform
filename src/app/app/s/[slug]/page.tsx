import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { inr, num, pct, tone } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { BuyBox } from "./BuyBox";

function Spark({ pts }: { pts: number[] }) {
  if (pts.length < 2) return null;
  const W = 340, H = 120, min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * W, H - 8 - ((p - min) / span) * (H - 24)]);
  const d = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const up = pts[pts.length - 1] >= pts[0];
  const c = up ? "var(--gain)" : "var(--loss)";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-32" role="img" aria-label={`Price moved from ${pts[0]} to ${pts[pts.length - 1]}`}>
      <path d={`${d} L${W} ${H} L0 ${H} Z`} fill={c} opacity=".12" />
      <path d={d} fill="none" stroke={c} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

const RISK = ["Low", "Low to moderate", "Moderate", "Moderately high", "High", "Very high"];

export default async function SecurityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  const sec = await db.security.findUnique({ where: { slug }, include: { slabs: { orderBy: { minQty: "asc" } }, history: { orderBy: { date: "asc" }, take: 400 } } });
  if (!sec || sec.status !== "ACTIVE" || !sec.visibleInvestor) notFound();
  const group = user.priceGroupId ? await db.priceGroup.findUnique({ where: { id: user.priceGroupId } }) : null;
  const facts = (sec.attributes && typeof sec.attributes === "object" ? Object.entries(sec.attributes as Record<string, unknown>) : []).slice(0, 6);
  const isFund = sec.type === "MUTUAL_FUND";
  const tag = { UNLISTED: "Unlisted", LISTED: "NSE / BSE", MUTUAL_FUND: sec.category ?? "Mutual fund", BASKET: "Basket" }[sec.type];

  return (
    <div className="bg-bg min-h-dvh flex flex-col">
      <div className="px-3 pt-3"><Link href="/app/markets" aria-label="Back" className="w-11 h-11 flex items-center justify-center"><Icon name="back" /></Link></div>
      <div className="px-5 flex flex-col gap-1">
        <span className="chip bg-surface text-primary self-start">{tag}</span>
        <h1 className="text-2xl font-extrabold mt-1.5">{sec.name}</h1>
        <div className="text-sm text-muted">{[sec.sector, sec.isin && `ISIN ${sec.isin}`].filter(Boolean).join(" · ")}</div>
        <div className="flex items-baseline gap-3 mt-1.5"><span className="font-display font-extrabold text-3xl num">{inr(sec.price, isFund ? 2 : 0)}</span><span className={`font-semibold text-sm ${tone(sec.change1y)}`}>{pct(sec.change1y)} in 1 year</span></div>
      </div>
      <div className="px-5 pt-2"><Spark pts={sec.history.map((h) => num(h.price))} /></div>

      {isFund && sec.riskLevel && (
        <div className="px-5 pt-3">
          <div className="text-sm text-muted mb-2">Risk: {RISK[sec.riskLevel - 1]}</div>
          <div className="flex gap-1">{RISK.map((_, i) => <div key={i} className={`flex-1 h-2 rounded ${i < sec.riskLevel! ? "bg-loss" : "bg-line"}`} style={{ opacity: i < sec.riskLevel! ? 0.35 + i * 0.13 : 1 }} />)}</div>
        </div>
      )}

      {facts.length > 0 && (
        <div className="px-5 pt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {facts.map(([k, v]) => <div key={k} className="bg-surface rounded-xl p-3"><div className="text-xs text-muted">{k}</div><div className="font-bold">{String(v)}</div></div>)}
        </div>
      )}
      {sec.about && <p className="px-5 pt-4 text-[15px] leading-relaxed text-muted">{sec.about}</p>}
      {!isFund && sec.slabs.length > 0 && (
        <div className="mx-5 mt-4 border border-line rounded-xl p-3 text-sm flex flex-col gap-1">
          <b>Better price on bigger orders</b>
          {sec.slabs.map((s) => <div key={s.id} className="flex justify-between"><span className="text-muted">{s.minQty}+ shares</span><span className="num">{inr(s.price)}</span></div>)}
        </div>
      )}
      <div className="flex-1 min-h-6" />
      {sec.type === "LISTED" ? (
        <p className="px-5 pb-6 text-sm text-muted">Live stock orders go through your linked broker. Broker linking comes in phase 3.</p>
      ) : (
        <BuyBox id={sec.id} type={sec.type} price={num(sec.price)} minQty={sec.minQty} lotSize={sec.lotSize} slabs={sec.slabs.map((s) => ({ minQty: s.minQty, price: num(s.price) }))} discountPct={num(group?.discountPct)} />
      )}
    </div>
  );
}
