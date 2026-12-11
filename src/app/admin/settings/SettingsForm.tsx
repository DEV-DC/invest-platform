"use client";
import { useActionState, useState } from "react";

const LABELS: Record<string, string> = {
  name: "Brand name", tagline: "Tagline", logoUrl: "Logo image URL (blank = built-in mark)",
  primary: "Primary colour", primaryDark: "Dark primary (header, hero)", accent: "Accent (buttons, highlights)", ink: "Text", muted: "Secondary text",
  bg: "Background", surface: "Panels", line: "Borders", gain: "Gain colour", loss: "Loss colour", radius: "Corner radius (e.g. 14px)",
  fontDisplay: "Heading font (any Google Font)", fontBody: "Body font (any Google Font)",
  legalName: "Company legal name", address: "Registered address", email: "Support email", phone: "Support phone", whatsapp: "WhatsApp number",
  sebiReg: "SEBI registration no.", arn: "AMFI ARN", disclaimer: "Risk disclaimer (footer)",
  unlisted: "Unlisted shares", stocks: "Live stocks", mutualFunds: "Mutual funds", baskets: "Baskets", partnerSignup: "Partner sign-up", liveTicker: "Market ticker on website",
  priceLockMinutes: "Price lock (minutes)", stampDutyPct: "Stamp duty (%)", partnerCommissionPct: "Partner commission (% of order)", minOrderValue: "Minimum order (₹)",
  mode: "Payment mode: mock or razorpay", allowUpi: "Allow UPI", allowNetbanking: "Allow netbanking", allowNeft: "Allow NEFT / RTGS",
};

export function SettingsForm({ group, values, action }: { group: string; values: Record<string, unknown>; action: (s: { ok?: boolean; error?: string }, f: FormData) => Promise<{ ok?: boolean; error?: string }> }) {
  const [state, formAction, pending] = useActionState(action, {});
  const [live, setLive] = useState(values);
  const isHex = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  return (
    <form action={formAction} className="card p-5 sm:p-7 flex flex-col gap-5">
      <div className="grid gap-5 grid-cols-1 md:grid-cols-2">
        {Object.entries(values).map(([k, v]) => {
          const id = `${group}-${k}`;
          if (typeof v === "boolean")
            return (
              <label key={k} htmlFor={id} className="flex items-center gap-3 h-11 cursor-pointer">
                <input id={id} name={k} type="checkbox" defaultChecked={v} className="w-5 h-5 accent-[var(--primary)]" />
                <span className="font-medium">{LABELS[k] ?? k}</span>
              </label>
            );
          const long = k === "disclaimer" || k === "address";
          return (
            <div key={k} className={long ? "md:col-span-2" : ""}>
              <label htmlFor={id} className="label">{LABELS[k] ?? k}</label>
              {isHex(v) ? (
                <div className="flex gap-2">
                  <input type="color" aria-label={`${LABELS[k]} picker`} value={String(live[k])} onChange={(e) => setLive({ ...live, [k]: e.target.value })} className="w-12 h-11 rounded-lg border border-line p-1 bg-bg" />
                  <input id={id} name={k} value={String(live[k])} onChange={(e) => setLive({ ...live, [k]: e.target.value })} className="input font-mono" />
                </div>
              ) : long ? (
                <textarea id={id} name={k} defaultValue={String(v)} rows={3} className="input h-auto py-2.5" />
              ) : (
                <input id={id} name={k} type={typeof v === "number" ? "number" : "text"} step="any" defaultValue={String(v)} className="input" />
              )}
            </div>
          );
        })}
      </div>
      {group === "theme" && (
        <div className="rounded-card overflow-hidden border border-line" aria-label="Preview">
          <div style={{ background: String(live.primaryDark), color: "#fff" }} className="p-5 flex flex-wrap items-center justify-between gap-3">
            <b style={{ fontFamily: String(live.fontDisplay) }} className="text-xl">Preview of your header</b>
            <span style={{ background: String(live.accent), color: String(live.primaryDark), borderRadius: String(live.radius) }} className="px-4 py-2 font-bold">Open free account</span>
          </div>
          <div style={{ background: String(live.bg), color: String(live.ink) }} className="p-5 flex flex-wrap gap-6">
            <span style={{ background: String(live.primary), borderRadius: String(live.radius) }} className="px-4 py-2 text-white font-semibold">Primary button</span>
            <span style={{ color: String(live.gain) }} className="font-semibold">+12.4%</span>
            <span style={{ color: String(live.loss) }} className="font-semibold">−3.1%</span>
            <span style={{ color: String(live.muted) }}>Secondary text</span>
          </div>
        </div>
      )}
      <div className="flex items-center gap-4">
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        {state.ok && <span role="status" className="text-sm text-gain font-medium">Saved. The site uses it now.</span>}
        {state.error && <span role="alert" className="text-sm text-loss">{state.error}</span>}
      </div>
    </form>
  );
}
