"use client";
import { useActionState, useMemo, useState } from "react";
import { placeOrder } from "../../actions";

type Slab = { minQty: number; price: number };

export function BuyBox({ id, type, price, minQty, lotSize, slabs, discountPct }: { id: string; type: string; price: number; minQty: number; lotSize: number; slabs: Slab[]; discountPct: number }) {
  const [state, action, pending] = useActionState(placeOrder, {});
  const isFund = type === "MUTUAL_FUND";
  const step = Math.max(lotSize, 1);
  const [qty, setQty] = useState(Math.max(minQty, step));
  const [amount, setAmount] = useState(5000);
  const rate = useMemo(() => {
    let r = price;
    for (const s of slabs) if (qty >= s.minQty) r = Math.min(r, s.price);
    return Math.round(r * (1 - discountPct / 100) * 100) / 100;
  }, [qty, price, slabs, discountPct]);
  const fmt = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

  return (
    <form action={action} className="sticky bottom-[64px] bg-bg border-t border-line px-5 pt-4 pb-5 flex flex-col gap-3">
      <input type="hidden" name="securityId" value={id} />
      {isFund ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="amount" className="label">Amount to invest</label>
          <div className="flex gap-2">
            {[1000, 5000, 10000].map((v) => (
              <button type="button" key={v} onClick={() => setAmount(v)} className={`flex-1 h-11 rounded-lg text-sm ${amount === v ? "bg-primary-dark text-white font-semibold" : "border border-line"}`}>{fmt(v)}</button>
            ))}
          </div>
          <input id="amount" name="amount" type="number" min={100} step={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="input" />
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div className="flex items-center border border-line rounded-xl">
            <button type="button" aria-label="Fewer" onClick={() => setQty((q) => Math.max(minQty, q - step))} className="w-11 h-11 text-2xl">−</button>
            <input name="qty" aria-label="Quantity" inputMode="numeric" value={qty} onChange={(e) => setQty(Math.max(0, Number(e.target.value.replace(/\D/g, ""))))} className="w-16 text-center font-bold text-base outline-none" />
            <button type="button" aria-label="More" onClick={() => setQty((q) => q + step)} className="w-11 h-11 text-2xl">+</button>
          </div>
          <div className="text-right"><div className="text-xs text-muted num">{qty} × {fmt(rate)}</div><div className="font-display font-extrabold text-xl num">{fmt(qty * rate)}</div></div>
        </div>
      )}
      {state.error && <p role="alert" className="text-sm text-loss">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Placing order…" : isFund ? `Invest ${fmt(amount)}` : `Buy ${qty} shares`}</button>
    </form>
  );
}
