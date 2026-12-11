import bcrypt from "bcryptjs";
import { db } from "./db";
import { RESOURCES, resourceByKey, type Field, type Resource } from "./resources";
import { slugify } from "./format";

// Prisma delegates looked up by name; typed loosely on purpose so one code path serves every model.
type Delegate = {
  findMany(a: unknown): Promise<Record<string, unknown>[]>;
  findUnique(a: unknown): Promise<Record<string, unknown> | null>;
  count(a: unknown): Promise<number>;
  create(a: unknown): Promise<Record<string, unknown>>;
  update(a: unknown): Promise<Record<string, unknown>>;
  delete(a: unknown): Promise<Record<string, unknown>>;
};
export const delegate = (r: Resource) => (db as unknown as Record<string, Delegate>)[r.model];

export const PAGE_SIZE = 25;

export async function listRecords(r: Resource, q = "", page = 1) {
  const where: Record<string, unknown> = { ...(r.where ?? {}) };
  if (q && r.search.length) where.OR = r.search.map((f) => ({ [f]: { contains: q, mode: "insensitive" } }));
  const d = delegate(r);
  const [rows, total] = await Promise.all([
    d.findMany({ where, orderBy: r.orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    d.count({ where }),
  ]);
  const labels = await relationLabels(r, rows);
  return { rows, total, labels };
}

/** For relation columns: id → readable label, in one query per relation. */
async function relationLabels(r: Resource, rows: Record<string, unknown>[]) {
  const out: Record<string, Record<string, string>> = {};
  for (const f of r.fields.filter((f) => f.type === "relation" && r.list.includes(f.name))) {
    const target = resourceByKey(f.relation!.resource)!;
    const ids = [...new Set(rows.map((x) => x[f.name]).filter(Boolean))] as string[];
    if (!ids.length) continue;
    const found = await delegate(target).findMany({ where: { id: { in: ids } }, select: { id: true, [f.relation!.labelField]: true } });
    out[f.name] = Object.fromEntries(found.map((x) => [String(x.id), String(x[f.relation!.labelField] ?? x.id)]));
  }
  return out;
}

export async function relationOptions(f: Field) {
  const target = resourceByKey(f.relation!.resource)!;
  const rows = await delegate(target).findMany({
    where: { ...(target.where ?? {}), ...(f.relation!.where ?? {}) },
    select: { id: true, [f.relation!.labelField]: true },
    orderBy: { [f.relation!.labelField]: "asc" },
    take: 500,
  });
  return rows.map((x) => ({ value: String(x.id), label: String(x[f.relation!.labelField] ?? x.id) }));
}

export class FormError extends Error {}

/** Turns submitted form fields into Prisma data, following each field's type. */
export async function parseForm(r: Resource, form: FormData, isNew: boolean) {
  const data: Record<string, unknown> = {};
  for (const f of r.fields) {
    if (f.readOnly) continue;
    const raw = form.get(f.name);
    const v = raw == null ? "" : String(raw).trim();
    switch (f.type) {
      case "bool":
        data[f.name] = form.get(f.name) === "on";
        break;
      case "number":
      case "money":
        data[f.name] = v === "" ? null : Number(v);
        if (v !== "" && Number.isNaN(data[f.name])) throw new FormError(`${f.label} must be a number`);
        break;
      case "json":
        if (v === "") data[f.name] = null;
        else {
          try { data[f.name] = JSON.parse(v); } catch { throw new FormError(`${f.label} is not valid JSON`); }
        }
        break;
      case "tags":
        data[f.name] = v.split(",").map((s) => s.trim()).filter(Boolean);
        break;
      case "password":
        if (v) {
          if (v.length < 8) throw new FormError("Password must be at least 8 characters");
          data.passwordHash = await bcrypt.hash(v, 10);
        }
        break;
      case "relation":
      case "select":
      case "text":
      case "textarea":
        data[f.name] = v === "" ? null : v;
        break;
      case "date":
        break;
    }
    if (f.required && (data[f.name] === null || data[f.name] === "") && f.type !== "password") throw new FormError(`${f.label} is required`);
  }
  if (r.model === "security" && !data.slug && data.name) data.slug = slugify(String(data.name));
  if (r.model === "user") {
    if (data.email) data.email = String(data.email).toLowerCase();
  }
  if (isNew && r.defaults) Object.assign(data, { ...r.defaults, ...Object.fromEntries(Object.entries(data).filter(([, x]) => x !== null)) });
  // Required numbers in the schema cannot be null; drop nulls so Prisma defaults apply.
  for (const k of Object.keys(data)) if (data[k] === null && isNew) delete data[k];
  return data;
}

export const groupedResources = () => {
  const groups: Record<string, Resource[]> = {};
  for (const r of RESOURCES) (groups[r.group] ??= []).push(r);
  return groups;
};
