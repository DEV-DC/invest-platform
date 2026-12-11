type Num = number | string | { toString(): string } | null | undefined;

export const num = (v: Num) => (v == null ? 0 : Number(v.toString()));

export function inr(v: Num, digits = 0) {
  const n = num(v);
  return (n < 0 ? "−₹" : "₹") + Math.abs(n).toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function pct(v: Num, digits = 1) {
  const n = num(v);
  return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(digits) + "%";
}

export function compactInr(v: Num) {
  const n = num(v);
  if (n >= 1e7) return "₹" + (n / 1e7).toFixed(2) + " Cr";
  if (n >= 1e5) return "₹" + (n / 1e5).toFixed(2) + " L";
  return inr(n);
}

export const tone = (v: Num) => (num(v) > 0 ? "text-gain" : num(v) < 0 ? "text-loss" : "text-muted");

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
