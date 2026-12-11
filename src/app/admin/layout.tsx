import Link from "next/link";
import { currentUser, can } from "@/lib/auth";
import { groupedResources } from "@/lib/admin-data";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/Icon";
import { logout } from "../login/actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  // The login page renders without the shell.
  if (!user || user.kind !== "STAFF") return <>{children}</>;
  const groups = groupedResources();
  const custom = [
    { href: "/admin", label: "Dashboard", perm: "dashboard.read" },
    { href: "/admin/settlements", label: "Demat transfers", perm: "settlements.read" },
    { href: "/admin/settings", label: "Settings and theme", perm: "settings.read" },
  ];
  return (
    <div className="min-h-dvh bg-surface flex flex-wrap">
      <aside className="flex-[1_1_250px] max-w-full lg:max-w-[270px] bg-primary-dark text-white/80 px-3.5 py-5 flex flex-col gap-4 text-sm">
        <div className="px-2"><Logo href="/admin" light suffix="Admin" /></div>
        <nav className="flex flex-col gap-0.5">
          {custom.filter((c) => can(user, c.perm)).map((c) => (
            <Link key={c.href} href={c.href} className="px-2.5 py-2 rounded-lg hover:bg-white/10 hover:text-white">{c.label}</Link>
          ))}
        </nav>
        {Object.entries(groups).map(([g, rs]) => {
          const visible = rs.filter((r) => can(user, `${r.perm}.read`));
          if (!visible.length) return null;
          return (
            <nav key={g} className="flex flex-col gap-0.5">
              <div className="px-2.5 pb-1 text-xs text-white/50">{g}</div>
              {visible.map((r) => (
                <Link key={r.key} href={`/admin/r/${r.key}`} className="px-2.5 py-2 rounded-lg hover:bg-white/10 hover:text-white">{r.label}</Link>
              ))}
            </nav>
          );
        })}
        <div className="mt-auto px-2.5 pt-4 border-t border-white/15 flex items-center justify-between gap-2">
          <span className="truncate"><span className="block text-white font-semibold">{user.name}</span><span className="text-xs">{user.role?.name}</span></span>
          <form action={logout}><button aria-label="Log out" className="w-10 h-10 rounded-lg hover:bg-white/10 flex items-center justify-center"><Icon name="logout" size={18} /></button></form>
        </div>
      </aside>
      <main className="flex-[999_1_560px] min-w-0 p-4 sm:p-8">{children}</main>
    </div>
  );
}
