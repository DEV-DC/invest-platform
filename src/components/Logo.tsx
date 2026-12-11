import Link from "next/link";
import { getSettings } from "@/lib/settings";

export async function Logo({ href = "/", light = false, suffix }: { href?: string; light?: boolean; suffix?: string }) {
  const s = await getSettings();
  return (
    <Link href={href} className={`flex items-center gap-2.5 font-display font-extrabold text-xl ${light ? "text-white" : "text-ink"}`}>
      {s.brand.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.brand.logoUrl} alt="" className="h-8 w-auto" />
      ) : (
        <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
          <rect width="30" height="30" rx="8" fill="var(--accent)" />
          <path d="M7 21 L13 14 L17 17 L23 9" stroke="var(--primary-dark)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span>{s.brand.name}{suffix ? <span className="font-semibold opacity-70"> {suffix}</span> : null}</span>
    </Link>
  );
}
