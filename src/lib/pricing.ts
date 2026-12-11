import type { PriceGroup, PriceSlab, Security } from "@prisma/client";
import { num } from "./format";

/**
 * The price a given user pays for a quantity.
 * Order of rules: base price → best matching quantity slab → price-group discount.
 */
export function quote(sec: Pick<Security, "price"> & { slabs?: PriceSlab[] }, qty: number, group?: PriceGroup | null, stampDutyPct = 0.015) {
  let rate = num(sec.price);
  let slab: PriceSlab | undefined;
  for (const s of sec.slabs ?? []) {
    if (qty >= s.minQty && (!slab || s.minQty > slab.minQty)) slab = s;
  }
  if (slab) rate = Math.min(rate, num(slab.price));
  if (group && num(group.discountPct)) rate = rate * (1 - num(group.discountPct) / 100);
  rate = Math.round(rate * 100) / 100;
  const amount = Math.round(rate * qty * 100) / 100;
  const charges = Math.ceil((amount * stampDutyPct) / 100);
  return { rate, amount, charges, total: amount + charges, slabMinQty: slab?.minQty ?? null };
}
