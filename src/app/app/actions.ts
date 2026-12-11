"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { quote } from "@/lib/pricing";
import { orderNumber, markPaid } from "@/lib/orders";
import { createRazorpayOrder, razorpayEnabled, verifyCheckoutSignature } from "@/lib/payments";
import { num } from "@/lib/format";

export async function placeOrder(_: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const user = await requireUser();
  const s = await getSettings();
  const sec = await db.security.findUnique({ where: { id: String(form.get("securityId")) }, include: { slabs: true } });
  if (!sec || sec.status !== "ACTIVE" || !sec.visibleInvestor) return { error: "This product is not available right now." };
  if (sec.type === "LISTED") return { error: "Stocks are bought through your linked broker." };

  let qty: number;
  if (sec.type === "MUTUAL_FUND") {
    const amount = Number(form.get("amount"));
    if (!(amount >= 100)) return { error: "Minimum amount is ₹100." };
    qty = Math.floor((amount / num(sec.price)) * 10000) / 10000;
  } else {
    qty = Math.floor(Number(form.get("qty")));
    if (!(qty >= sec.minQty)) return { error: `Minimum is ${sec.minQty} shares.` };
    if (sec.lotSize > 1 && qty % sec.lotSize) return { error: `Buy in multiples of ${sec.lotSize}.` };
  }
  const group = user.priceGroupId ? await db.priceGroup.findUnique({ where: { id: user.priceGroupId } }) : null;
  const q = quote(sec, qty, group, sec.type === "MUTUAL_FUND" ? 0.005 : s.trading.stampDutyPct);
  if (sec.type !== "MUTUAL_FUND" && q.amount < s.trading.minOrderValue) return { error: `Minimum order is ₹${s.trading.minOrderValue.toLocaleString("en-IN")}.` };

  const order = await db.order.create({
    data: {
      number: orderNumber(), userId: user.id, partnerId: user.partnerId, securityId: sec.id, qty,
      rate: q.rate, costRate: sec.sellPrice, amount: q.amount, charges: q.charges,
      lockedUntil: new Date(Date.now() + s.trading.priceLockMinutes * 60_000),
    },
  });
  redirect(`/app/orders/${order.id}`);
}

/** Starts a payment. In mock mode it succeeds at once so the whole flow can be tested. */
export async function startPayment(orderId: string, method: string) {
  const user = await requireUser();
  const s = await getSettings();
  const o = await db.order.findFirst({ where: { id: orderId, userId: user.id } });
  if (!o || o.status !== "CREATED") return { error: "This order cannot be paid." };
  if (o.lockedUntil && o.lockedUntil < new Date()) return { error: "The price lock has expired. Please place the order again." };
  const total = num(o.amount) + num(o.charges);

  if (s.payments.mode === "razorpay" && razorpayEnabled()) {
    const rz = await createRazorpayOrder(total, o.number);
    const p = await db.payment.create({ data: { orderId: o.id, gateway: "razorpay", gatewayRef: rz.id, amount: total, method } });
    return { razorpay: { key: process.env.RAZORPAY_KEY_ID!, orderId: rz.id, amount: rz.amount, paymentId: p.id, name: s.brand.name, mobile: user.mobile ?? "" } };
  }
  const p = await db.payment.create({ data: { orderId: o.id, gateway: "mock", gatewayRef: `mock_${o.id}`, amount: total, method } });
  await markPaid(p.id, `MOCK${Date.now()}`, method);
  return { ok: true };
}

export async function confirmRazorpay(paymentId: string, rzOrderId: string, rzPaymentId: string, signature: string) {
  await requireUser();
  if (!verifyCheckoutSignature(rzOrderId, rzPaymentId, signature)) return { error: "Payment could not be verified." };
  await markPaid(paymentId, rzPaymentId, "razorpay");
  return { ok: true };
}

export async function cancelOrder(orderId: string) {
  const user = await requireUser();
  await db.order.updateMany({ where: { id: orderId, userId: user.id, status: "CREATED" }, data: { status: "CANCELLED" } });
  redirect("/app/orders");
}
