"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { delegate, FormError, parseForm } from "@/lib/admin-data";
import { resourceByKey } from "@/lib/resources";
import { db } from "@/lib/db";
import { SETTING_DEFAULTS, type SettingKey } from "@/lib/settings";
import { markCredited } from "@/lib/orders";

export async function saveRecord(key: string, id: string, _: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const r = resourceByKey(key);
  if (!r || r.readOnly) return { error: "This list cannot be edited." };
  const user = await requireStaff(`${r.perm}.write`);
  const isNew = id === "new";
  if (isNew && r.noCreate) return { error: "New records are not added here." };
  let saved: Record<string, unknown>;
  try {
    const data = await parseForm(r, form, isNew);
    const d = delegate(r);
    if (isNew) saved = await d.create({ data });
    else {
      const before = await d.findUnique({ where: { id } });
      saved = await d.update({ where: { id }, data });
      await audit(user.id, `${r.key}.update`, r.model, id, before, data);
    }
    if (isNew) await audit(user.id, `${r.key}.create`, r.model, String(saved.id), undefined, data);
  } catch (e) {
    if (e instanceof FormError) return { error: e.message };
    const msg = (e as Error).message || "";
    if (msg.includes("Unique constraint")) return { error: "Another record already uses one of these unique values (slug, email, mobile or name)." };
    console.error(e);
    return { error: "Could not save. Check the values and try again." };
  }
  revalidatePath("/", "layout");
  redirect(`/admin/r/${key}?saved=1`);
}

export async function deleteRecord(key: string, id: string) {
  const r = resourceByKey(key);
  if (!r || r.noDelete || r.readOnly) return;
  const user = await requireStaff(`${r.perm}.write`);
  const d = delegate(r);
  const before = await d.findUnique({ where: { id } });
  try {
    await d.delete({ where: { id } });
  } catch {
    redirect(`/admin/r/${key}/${id}?error=in-use`);
  }
  await audit(user.id, `${r.key}.delete`, r.model, id, before);
  revalidatePath("/", "layout");
  redirect(`/admin/r/${key}`);
}

export async function saveSettings(group: SettingKey, _: { ok?: boolean; error?: string }, form: FormData) {
  const user = await requireStaff("settings.write");
  const defaults = SETTING_DEFAULTS[group] as Record<string, unknown>;
  const value: Record<string, unknown> = {};
  for (const [k, def] of Object.entries(defaults)) {
    const raw = form.get(k);
    if (typeof def === "boolean") value[k] = raw === "on";
    else if (typeof def === "number") {
      const n = Number(raw);
      if (Number.isNaN(n)) return { error: `${k} must be a number` };
      value[k] = n;
    } else value[k] = raw == null ? def : String(raw).trim();
  }
  const before = await db.setting.findUnique({ where: { key: group } });
  await db.setting.upsert({ where: { key: group }, create: { key: group, value: value as object }, update: { value: value as object } });
  await audit(user.id, "settings.update", "Setting", group, before?.value, value);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resetSettings(group: SettingKey) {
  const user = await requireStaff("settings.write");
  await db.setting.deleteMany({ where: { key: group } });
  await audit(user.id, "settings.reset", "Setting", group);
  revalidatePath("/", "layout");
}

export async function creditOrder(orderId: string, form: FormData) {
  const user = await requireStaff("settlements.write");
  await markCredited(orderId, user.id, String(form.get("dis") || "").trim() || undefined);
  revalidatePath("/admin", "layout");
}
