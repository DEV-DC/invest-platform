import Link from "next/link";
import type { SecurityType } from "@prisma/client";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { inr, pct, tone } from "@/lib/format";
import { Icon } from "@/components/Icon";

const TABS = [
  { id: "unlisted", label: "Unlisted", type: "UNLISTED", flag: "unlisted" },
  { id: "stocks", label: "Stocks", type: "LISTED", flag: "stocks" },
  { id: "funds", label: "Funds", type: "MUTUAL_FUND", flag: "mutualFunds" },
  { id: "baskets", label: "Baskets", type: "BASKET", flag: "baskets" },
] as const;

export default async function Markets({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const sp = await searchParams;
  const s = await getSettings();
  const tabs = TABS.filter((t) => s.features[t.flag]);
  const tab = tabs.find((t) => t.id === sp.tab) ?? tabs[0];
  const q = (sp.q ?? "").trim();
  const items = tab
    ? await db.security.findMany({
        where: {
          type: tab.type as SecurityType, status: "ACTIVE", visibleInvestor: true,
          NOT: tab.type === "LISTED" ? { sector: "Index" } : undefined,
          ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sector: { contains: q, mode: "insensitive" } }, { symbol: { contains: q, mode: "insensitive" } }] } : {}),
        },
        orderBy: [{ featured: "desc" }, { name: "asc" }],
        take: 100,
      })
    : [];
  return (
    <div className="bg-bg min-h-dvh">
      <div className="px-5 pt-6 pb-3 flex flex-col gap-4 sticky top-0 bg-bg z-10">
        <h1 className="text-3xl font-extrabold">Markets</h1>
        <form className="flex items-center gap-2.5 border border-line rounded-xl px-3.5 h-12">
          <Icon name="search" size={18} className="text-muted" />
          <input type="hidden" name="tab" value={tab?.id} />
          <input name="q" defaultValue={q} placeholder="Search by name, sector or symbol" aria-label="Search" className="flex-1 outline-none text-base bg-transparent" />
        </form>
        <div className="flex gap-1.5 bg-surface rounded-xl p-1">
          {tabs.map((t) => (
            <Link key={t.id} href={`/app/markets?tab=${t.id}`} className={`flex-1 h-10 rounded-lg flex items-center justify-center text-sm ${t.id === tab?.id ? "bg-bg font-semibold shadow-sm text-primary-dark" : "text-muted"}`}>{t.label}</Link>
          ))}
        </div>
      </div>
      <ul className="px-5">
        {items.length === 0 && <li className="py-10 text-center text-muted">No matches. Try another name.</li>}
        {items.map((i) => (
          <li key={i.id}>
            <Link href={`/app/s/${i.slug}`} className="flex items-center gap-3 py-3 border-b border-line">
              <span className="w-10 h-10 rounded-xl bg-surface text-primary font-bold flex items-center justify-center shrink-0">{i.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
              <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{i.name}</span><span className="text-xs text-muted">{i.type === "MUTUAL_FUND" ? i.category : [i.symbol, i.sector].filter(Boolean).join(" · ")}</span></span>
              <span className="text-right"><span className="block font-semibold num">{inr(i.price, i.type === "UNLISTED" ? 0 : 2)}</span><span className={`text-xs ${tone(i.change1y)}`}>{pct(i.change1y)} 1Y</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
