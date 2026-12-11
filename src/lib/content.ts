import { cache } from "react";
import { db } from "./db";

export type Block = { title: string; body: string; data: unknown; active: boolean };
type Item = { title?: string; text?: string; [k: string]: unknown };

export const getContent = cache(async (page: string) => {
  const rows = await db.contentBlock.findMany({ where: { page }, orderBy: { sort: "asc" } }).catch(() => []);
  const map: Record<string, Block> = {};
  for (const r of rows) map[r.key] = { title: r.title ?? "", body: r.body ?? "", data: r.data, active: r.active };
  return {
    has: (k: string) => map[k]?.active !== false,
    title: (k: string, fallback = "") => map[k]?.title || fallback,
    body: (k: string, fallback = "") => map[k]?.body || fallback,
    items: (k: string, fallback: Item[] = []): Item[] => (Array.isArray(map[k]?.data) ? (map[k].data as Item[]) : fallback),
  };
});

export const getNav = cache(async (area: "header" | "footer") =>
  db.navItem.findMany({ where: { area, active: true }, orderBy: { sort: "asc" } }).catch(() => []),
);
