import Link from "next/link";
import { db } from "@/lib/db";
import { getContent } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { inr, pct, tone, num } from "@/lib/format";
import { Icon } from "@/components/Icon";

export const revalidate = 60;

export default async function Home() {
  const [s, c, unlisted, funds, indices, faqs] = await Promise.all([
    getSettings(),
    getContent("home"),
    db.security.findMany({ where: { type: "UNLISTED", status: "ACTIVE", visibleInvestor: true }, orderBy: [{ featured: "desc" }, { name: "asc" }], take: 6 }),
    db.security.findMany({ where: { type: "MUTUAL_FUND", status: "ACTIVE", visibleInvestor: true }, orderBy: [{ featured: "desc" }, { change1y: "desc" }], take: 3 }),
    db.security.findMany({ where: { type: "LISTED", status: "ACTIVE", sector: "Index" }, orderBy: { name: "asc" }, take: 4 }),
    db.faq.findMany({ where: { active: true }, orderBy: { sort: "asc" } }),
  ]);
  const products = c.items("products", [
    { title: "Unlisted and pre-IPO", text: "Own companies before they list.", href: "/app/markets?tab=unlisted", icon: "building" },
    { title: "Live stocks", text: "Real-time NSE and BSE prices.", href: "/app/markets?tab=stocks", icon: "chart" },
    { title: "Mutual funds", text: "Direct plans with SIP.", href: "/app/markets?tab=funds", icon: "clock" },
  ]).filter((p) => (p.icon === "building" ? s.features.unlisted : p.icon === "chart" ? s.features.stocks : p.icon === "clock" ? s.features.mutualFunds : true));
  const steps = c.items("steps");
  const trust = c.items("trust");

  return (
    <>
      {c.has("hero") && (
        <section className="bg-primary-dark text-white">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 pt-10 pb-16 flex flex-wrap gap-12 items-center">
            <div className="flex-[1_1_440px] flex flex-col gap-6">
              <h1 className="text-4xl sm:text-5xl font-extrabold leading-[1.05] text-balance">{c.title("hero", s.brand.tagline)}</h1>
              <p className="text-lg leading-relaxed text-white/80 max-w-xl">{c.body("hero")}</p>
              <div className="flex flex-wrap gap-3">
                <Link href="/login" className="btn-accent">Start investing</Link>
                <Link href="#prices" className="btn border border-white/25 hover:bg-white/10">See today’s prices</Link>
              </div>
            </div>
            <div className="flex-[1_1_380px] flex justify-center">
              <div className="w-full max-w-md bg-bg text-ink rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
                <div className="text-sm text-muted">Today’s top unlisted</div>
                {unlisted.slice(0, 4).map((u) => (
                  <Link key={u.id} href={`/app/s/${u.slug}`} className="flex justify-between gap-3 py-2 border-t border-line first:border-0">
                    <span><span className="block font-semibold">{u.name}</span><span className="text-xs text-muted">{u.sector}</span></span>
                    <span className="text-right"><span className="block font-semibold num">{inr(u.price)}</span><span className={`text-xs ${tone(u.change1y)}`}>{pct(u.change1y)} 1Y</span></span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {s.features.liveTicker && indices.length > 0 && (
        <div className="bg-surface border-b border-line">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-3 flex flex-wrap gap-x-8 gap-y-2 text-[15px] items-center">
            <span className="flex items-center gap-2 font-semibold"><span className="w-2 h-2 rounded-full bg-gain" />Markets</span>
            {indices.map((i) => (
              <span key={i.id}>{i.name} <b className="num">{num(i.price).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</b> <span className={tone(i.change1y)}>{pct(i.change1y, 2)}</span></span>
            ))}
          </div>
        </div>
      )}

      <section className="mx-auto max-w-[1240px] px-4 sm:px-6 pt-16 flex flex-col gap-8">
        <h2 className="text-3xl sm:text-4xl font-extrabold max-w-2xl">{c.title("products", "Three ways to grow your money, one login")}</h2>
        <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
          {products.map((p) => (
            <Link key={String(p.title)} href={String(p.href ?? "/login")} className="card p-7 flex flex-col gap-3 hover:border-primary transition">
              <span className="w-12 h-12 rounded-xl bg-surface text-primary flex items-center justify-center"><Icon name={String(p.icon ?? "chart")} size={24} /></span>
              <h3 className="text-xl font-bold">{p.title}</h3>
              <p className="text-muted leading-relaxed">{p.text}</p>
            </Link>
          ))}
        </div>
      </section>

      {s.features.unlisted && (
        <section id="prices" className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16 flex flex-col gap-5">
          <div className="flex flex-wrap justify-between items-end gap-3">
            <div><h2 className="text-3xl sm:text-4xl font-extrabold">Today’s unlisted prices</h2><p className="text-muted mt-1">Prices update during the day.</p></div>
            <Link href="/app/markets" className="font-semibold text-primary">View all →</Link>
          </div>
          <div className="overflow-x-auto card">
            <table className="tbl min-w-[680px]">
              <thead><tr><th>Company</th><th>Sector</th><th className="text-right">Price / share</th><th className="text-right">1 year</th><th className="text-right">Min. investment</th><th /></tr></thead>
              <tbody>
                {unlisted.map((u) => (
                  <tr key={u.id}>
                    <td className="font-semibold">{u.name}</td><td>{u.sector}</td>
                    <td className="text-right num">{inr(u.price)}</td>
                    <td className={`text-right ${tone(u.change1y)}`}>{pct(u.change1y)}</td>
                    <td className="text-right num">{inr(num(u.price) * u.minQty)}</td>
                    <td className="text-right"><Link href={`/app/s/${u.slug}`} className="font-semibold text-primary">Buy</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {c.has("steps") && steps.length > 0 && (
        <section className="bg-surface">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16 flex flex-col gap-8">
            <h2 className="text-3xl sm:text-4xl font-extrabold">{c.title("steps", "How it works")}</h2>
            <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(230px,1fr))]">
              {steps.map((st, i) => (
                <div key={i} className="bg-bg rounded-card p-6 flex flex-col gap-2">
                  <span className={`w-10 h-10 rounded-full font-bold flex items-center justify-center ${i === steps.length - 1 ? "bg-accent text-primary-dark" : "bg-primary text-white"}`}>{i + 1}</span>
                  <h3 className="text-lg font-bold">{st.title}</h3>
                  <p className="text-muted leading-relaxed">{st.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {s.features.mutualFunds && funds.length > 0 && (
        <section className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16 flex flex-col gap-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold">Popular mutual funds</h2>
          <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(260px,1fr))]">
            {funds.map((f) => (
              <Link key={f.id} href={`/app/s/${f.slug}`} className="card p-6 flex flex-col gap-3 hover:border-primary transition">
                <span className="text-sm text-muted">{f.category}</span>
                <span className="font-bold text-lg">{f.name}</span>
                <span className="flex justify-between"><span className="text-muted">1Y return</span><b className={tone(f.change1y)}>{pct(f.change1y)}</b></span>
                <span className="flex justify-between"><span className="text-muted">NAV</span><b className="num">{inr(f.price, 2)}</b></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {c.has("trust") && trust.length > 0 && (
        <section className="bg-primary-dark text-white">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16 flex flex-wrap gap-10">
            <div className="flex-[1_1_340px] flex flex-col gap-3"><h2 className="text-3xl font-extrabold">{c.title("trust", "Built on rules you can check")}</h2><p className="text-white/75 leading-relaxed">{c.body("trust")}</p></div>
            <div className="flex-[2_1_500px] grid gap-4 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
              {trust.map((t, i) => (
                <div key={i} className="border border-white/20 rounded-card p-5">
                  <div className="font-bold">{t.title}</div>
                  <div className="text-white/70 text-sm mt-1">{String(t.text ?? "").replace("{sebiReg}", s.legal.sebiReg).replace("{arn}", s.legal.arn)}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="bg-surface">
          <div className="mx-auto max-w-[880px] px-4 sm:px-6 py-16">
            <h2 className="text-3xl font-extrabold mb-4">Questions people ask</h2>
            {faqs.map((f, i) => (
              <details key={f.id} open={i === 0} className="border-b border-line group">
                <summary className="cursor-pointer list-none py-4 font-semibold text-lg flex justify-between">{f.question}<span className="text-muted group-open:rotate-45 transition">+</span></summary>
                <p className="pb-5 text-muted leading-relaxed">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {c.has("cta") && (
        <section className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16 flex flex-wrap gap-6 items-center justify-between">
          <h2 className="text-3xl sm:text-4xl font-extrabold max-w-2xl">{c.title("cta", "Open your free account today")}</h2>
          <Link href="/login" className="btn-accent">Open free account</Link>
        </section>
      )}
    </>
  );
}
