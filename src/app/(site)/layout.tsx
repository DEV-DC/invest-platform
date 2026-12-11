import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getNav } from "@/lib/content";
import { getSettings } from "@/lib/settings";
import { currentUser } from "@/lib/auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, header, footer, user] = await Promise.all([getSettings(), getNav("header"), getNav("footer"), currentUser()]);
  const appHref = user ? (user.kind === "STAFF" ? "/admin" : user.kind === "PARTNER" ? "/partner" : "/app") : "/login";
  return (
    <>
      <header className="bg-primary-dark text-white">
        <nav className="mx-auto max-w-[1240px] px-4 sm:px-6 py-4 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Logo light />
          <div className="flex flex-wrap gap-x-6 gap-y-2 flex-1 text-[15px]">
            {header.map((n) => (
              <Link key={n.id} href={n.href} className="text-white/80 hover:text-white">{n.label}</Link>
            ))}
          </div>
          <div className="flex gap-3">
            {user ? (
              <Link href={appHref} className="btn-accent h-11">Open my account</Link>
            ) : (
              <>
                <Link href="/login" className="btn h-11 border border-white/25 hover:bg-white/10">Log in</Link>
                <Link href="/login" className="btn-accent h-11">Open free account</Link>
              </>
            )}
          </div>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="bg-[color-mix(in_srgb,var(--primary-dark)_80%,black)] text-white/75 text-sm">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-12 flex flex-wrap gap-8">
          <div className="flex-[2_1_320px] flex flex-col gap-2">
            <span className="font-display font-extrabold text-xl text-white">{s.brand.name}</span>
            <span>{s.contact.legalName} · {s.contact.address}</span>
            <span>{s.contact.email} · {s.contact.phone}</span>
            <span>SEBI reg. {s.legal.sebiReg} · AMFI ARN {s.legal.arn}</span>
          </div>
          <div className="flex-[1_1_200px] flex flex-col gap-2">
            {footer.map((n) => (
              <Link key={n.id} href={n.href} className="hover:text-white">{n.label}</Link>
            ))}
          </div>
          <p className="basis-full pt-5 border-t border-white/15 leading-relaxed text-white/60">{s.legal.disclaimer}</p>
        </div>
      </footer>
    </>
  );
}
