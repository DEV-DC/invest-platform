import { cache } from "react";
import { db } from "./db";

/**
 * Every setting the super admin can change, with its default.
 * Add a key here and it shows up in Admin → Settings automatically.
 */
export const SETTING_DEFAULTS = {
  brand: {
    name: "Nivora",
    tagline: "Pre-IPO shares, stocks and mutual funds in one portfolio",
    logoUrl: "",
  },
  theme: {
    primary: "#0B5D4B",
    primaryDark: "#0B3D33",
    accent: "#E8B04A",
    ink: "#101413",
    muted: "#5B6662",
    bg: "#FFFFFF",
    surface: "#F4F6F5",
    line: "#E3E8E6",
    gain: "#0E8A5A",
    loss: "#C8433A",
    radius: "14px",
    fontDisplay: "Manrope",
    fontBody: "Inter",
  },
  contact: {
    legalName: "[YOUR COMPANY LEGAL NAME]",
    address: "[REGISTERED ADDRESS]",
    email: "support@example.in",
    phone: "[SUPPORT PHONE]",
    whatsapp: "",
  },
  legal: {
    sebiReg: "[YOUR SEBI REG NO]",
    arn: "[YOUR ARN]",
    disclaimer:
      "Investments in securities are subject to market risks. Unlisted shares are illiquid and carry higher risk; read all documents before investing. Mutual fund investments are subject to market risks; read scheme documents carefully.",
  },
  features: {
    unlisted: true,
    stocks: true,
    mutualFunds: true,
    baskets: true,
    partnerSignup: true,
    liveTicker: true,
  },
  trading: {
    priceLockMinutes: 15,
    stampDutyPct: 0.015,
    partnerCommissionPct: 1.0,
    minOrderValue: 10000,
  },
  payments: {
    mode: "mock", // "mock" | "razorpay"
    allowUpi: true,
    allowNetbanking: true,
    allowNeft: true,
  },
} as const;

type Widen<T> = T extends string ? string : T extends number ? number : T extends boolean ? boolean : { -readonly [K in keyof T]: Widen<T[K]> };
export type Settings = Widen<typeof SETTING_DEFAULTS>;
export type SettingKey = keyof Settings;

export const getSettings = cache(async (): Promise<Settings> => {
  let rows: { key: string; value: unknown }[] = [];
  try {
    rows = await db.setting.findMany();
  } catch {
    // database not reachable: fall back to defaults so the site still renders
  }
  const out = structuredClone(SETTING_DEFAULTS) as unknown as Record<string, Record<string, unknown>>;
  for (const r of rows) {
    if (r.key in out && r.value && typeof r.value === "object") {
      out[r.key] = { ...out[r.key], ...(r.value as Record<string, unknown>) };
    }
  }
  return out as unknown as Settings;
});

/** CSS variables for the theme, injected into <html>. */
export function themeCss(t: Settings["theme"]) {
  const safe = (v: string) => String(v).replace(/[;{}<>]/g, "");
  return `:root{--primary:${safe(t.primary)};--primary-dark:${safe(t.primaryDark)};--accent:${safe(t.accent)};--ink:${safe(t.ink)};--muted:${safe(t.muted)};--bg:${safe(t.bg)};--surface:${safe(t.surface)};--line:${safe(t.line)};--gain:${safe(t.gain)};--loss:${safe(t.loss)};--radius:${safe(t.radius)};--font-display:"${safe(t.fontDisplay)}",system-ui,sans-serif;--font-body:"${safe(t.fontBody)}",system-ui,sans-serif}`;
}

export function fontHref(t: Settings["theme"]) {
  const fam = (f: string) => encodeURIComponent(f.trim()).replace(/%20/g, "+");
  const fams = Array.from(new Set([t.fontDisplay, t.fontBody])).map((f) => `family=${fam(f)}:wght@400;500;600;700;800`);
  return `https://fonts.googleapis.com/css2?${fams.join("&")}&display=swap`;
}
