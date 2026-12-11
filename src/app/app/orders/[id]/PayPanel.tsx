"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmRazorpay, startPayment } from "../../actions";

type RazorpayResp = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open(): void } } }

function loadRazorpay() {
  return new Promise<void>((res, rej) => {
    if (window.Razorpay) return res();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res();
    s.onerror = () => rej(new Error("Could not load payment page"));
    document.body.appendChild(s);
  });
}

export function PayPanel({ orderId, total, methods, bank }: { orderId: string; total: string; methods: { id: string; name: string; sub: string }[]; bank: string }) {
  const [method, setMethod] = useState(methods[0]?.id);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  const pay = () =>
    start(async () => {
      setError("");
      const r = await startPayment(orderId, method);
      if ("error" in r && r.error) return setError(r.error);
      if ("razorpay" in r && r.razorpay) {
        const z = r.razorpay;
        try { await loadRazorpay(); } catch (e) { return setError((e as Error).message); }
        new window.Razorpay!({
          key: z.key, order_id: z.orderId, amount: z.amount, currency: "INR", name: z.name,
          prefill: { contact: z.mobile }, theme: { color: getComputedStyle(document.documentElement).getPropertyValue("--primary").trim() },
          handler: async (resp: RazorpayResp) => {
            const c = await confirmRazorpay(z.paymentId, resp.razorpay_order_id, resp.razorpay_payment_id, resp.razorpay_signature);
            if (c.error) setError(c.error);
            router.refresh();
          },
        }).open();
        return;
      }
      router.refresh();
    });

  return (
    <>
      <h2 className="px-5 pt-5 pb-2 font-bold">Pay with</h2>
      <div className="mx-5 bg-bg rounded-card px-4" role="radiogroup" aria-label="Payment method">
        {methods.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={method === m.id} onClick={() => setMethod(m.id)} className="w-full flex items-center gap-3 py-3.5 border-b border-line last:border-0 text-left">
            <span className={`w-5.5 h-5.5 rounded-full shrink-0 ${method === m.id ? "border-[7px] border-primary" : "border-2 border-line"}`} />
            <span><span className="block font-semibold">{m.name}</span><span className="text-xs text-muted">{m.sub}</span></span>
          </button>
        ))}
      </div>
      <p className="px-5 pt-3 text-xs text-muted leading-relaxed">Pay only from your bank account in KYC{bank ? `, ${bank}` : ""}. Payments from other accounts are refunded.</p>
      {error && <p role="alert" className="px-5 pt-2 text-sm text-loss">{error}</p>}
      <div className="flex-1" />
      <div className="sticky bottom-[64px] bg-bg border-t border-line px-5 pt-4 pb-5">
        <button onClick={pay} disabled={pending} className="btn-primary w-full">{pending ? "Opening payment…" : `Pay ${total}`}</button>
      </div>
    </>
  );
}
