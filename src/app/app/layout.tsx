import Link from "next/link";
import { Icon } from "@/components/Icon";
import { requireUser } from "@/lib/auth";

const tabs = [
  { href: "/app", label: "Home", icon: "home" },
  { href: "/app/markets", label: "Markets", icon: "chart" },
  { href: "/app/markets?tab=funds", label: "Funds", icon: "clock" },
  { href: "/app/orders", label: "Orders", icon: "card" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="min-h-dvh bg-surface">
      <div className="mx-auto max-w-[560px] min-h-dvh bg-surface pb-24 relative">{children}</div>
      <nav className="fixed bottom-0 inset-x-0 bg-bg border-t border-line z-20" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto max-w-[560px] grid grid-cols-4">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} className="flex flex-col items-center gap-1 py-2.5 text-xs text-muted hover:text-primary">
              <Icon name={t.icon} size={22} />{t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
