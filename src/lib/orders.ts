import { db } from "./db";
import { audit } from "./audit";
import { getSettings } from "./settings";
import { num } from "./format";

export function orderNumber() {
  const d = new Date();
  const yymm = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0");
  return `NV-${yymm}-${Math.floor(Math.random() * 1e6).toString().padStart(6, "0")}`;
}

/** Called once a payment is confirmed (webhook, checkout callback or mock). Idempotent. */
export async function markPaid(paymentId: string, paymentRef: string, method?: string, raw?: unknown) {
  const s = await getSettings();
  return db.$transaction(async (tx) => {
    const p = await tx.payment.findUnique({ where: { id: paymentId }, include: { order: true } });
    if (!p || p.status === "CAPTURED") return p;
    await tx.payment.update({
      where: { id: p.id },
      data: { status: "CAPTURED", paymentRef, method, raw: raw === undefined ? undefined : JSON.parse(JSON.stringify(raw)) },
    });
    await tx.order.update({ where: { id: p.orderId }, data: { status: "TRANSFER_PENDING" } });
    await tx.settlement.upsert({ where: { orderId: p.orderId }, create: { orderId: p.orderId }, update: {} });
    if (p.order.partnerId) {
      const amount = Math.round(num(p.order.amount) * s.trading.partnerCommissionPct) / 100;
      await tx.commission.upsert({
        where: { orderId: p.orderId },
        create: { orderId: p.orderId, partnerId: p.order.partnerId, amount },
        update: {},
      });
    }
    return p;
  });
}

/** Admin marks shares credited: closes the order and adds to the investor's holdings. */
export async function markCredited(orderId: string, actorId: string, disNumber?: string) {
  await db.$transaction(async (tx) => {
    const o = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    if (o.status === "CREDITED") return;
    await tx.settlement.upsert({
      where: { orderId },
      create: { orderId, disNumber, transferredAt: new Date(), creditedAt: new Date() },
      update: { disNumber: disNumber || undefined, transferredAt: new Date(), creditedAt: new Date() },
    });
    await tx.order.update({ where: { id: orderId }, data: { status: "CREDITED" } });
    const h = await tx.holding.findUnique({ where: { userId_securityId: { userId: o.userId, securityId: o.securityId } } });
    const sign = o.side === "BUY" ? 1 : -1;
    if (h) {
      const oq = num(o.qty);
      const qty = num(h.qty) + sign * oq;
      const avg = sign > 0 ? (num(h.qty) * num(h.avgCost) + oq * num(o.rate)) / qty : num(h.avgCost);
      await tx.holding.update({ where: { id: h.id }, data: { qty, avgCost: Math.round(avg * 100) / 100 } });
    } else if (sign > 0) {
      await tx.holding.create({ data: { userId: o.userId, securityId: o.securityId, qty: o.qty, avgCost: o.rate } });
    }
  });
  await audit(actorId, "settlement.credited", "Order", orderId, undefined, { disNumber });
}
