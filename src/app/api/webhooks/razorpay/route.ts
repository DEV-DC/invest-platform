import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyWebhook } from "@/lib/payments";
import { markPaid } from "@/lib/orders";

/** Razorpay → Dashboard → Webhooks: point to /api/webhooks/razorpay with events payment.captured and payment.failed. */
export async function POST(req: Request) {
  const body = await req.text();
  if (!verifyWebhook(body, req.headers.get("x-razorpay-signature") || "")) return NextResponse.json({ ok: false }, { status: 401 });
  const evt = JSON.parse(body);
  const p = evt?.payload?.payment?.entity;
  if (!p?.order_id) return NextResponse.json({ ok: true });
  const payment = await db.payment.findUnique({ where: { gatewayRef: p.order_id } });
  if (!payment) return NextResponse.json({ ok: true });
  if (evt.event === "payment.captured" || evt.event === "order.paid") await markPaid(payment.id, p.id, p.method, evt);
  if (evt.event === "payment.failed") await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED", raw: evt } });
  return NextResponse.json({ ok: true });
}
