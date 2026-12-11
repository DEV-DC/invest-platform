import { db } from "./db";

export async function audit(actorId: string | null, action: string, entity: string, entityId?: string | null, before?: unknown, after?: unknown) {
  const j = (v: unknown) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  await db.auditLog.create({ data: { actorId, action, entity, entityId: entityId ?? null, before: j(before), after: j(after) } });
}
