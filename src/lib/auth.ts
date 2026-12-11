import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

const COOKIE = "session";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-secret-change-me");

export type Session = { uid: string; kind: "INVESTOR" | "PARTNER" | "STAFF" };

export async function createSession(s: Session) {
  const token = await new SignJWT(s).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function readSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return { uid: String(payload.uid), kind: payload.kind as Session["kind"] };
  } catch {
    return null;
  }
}

export const currentUser = cache(async () => {
  const s = await readSession();
  if (!s) return null;
  return db.user.findUnique({ where: { id: s.uid }, include: { role: true } });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

export function can(user: CurrentUser | null, perm: string) {
  if (!user || user.kind !== "STAFF" || !user.active) return false;
  const perms = user.role?.permissions ?? [];
  if (perms.includes("*")) return true;
  const [area] = perm.split(".");
  return perms.includes(perm) || perms.includes(`${area}.*`);
}

export async function requireUser(kind?: Session["kind"]) {
  const u = await currentUser();
  if (!u || !u.active) redirect(kind === "STAFF" ? "/admin/login" : "/login");
  if (kind && u.kind !== kind) redirect(kind === "STAFF" ? "/admin/login" : "/login");
  return u;
}

export async function requireStaff(perm: string) {
  const u = await requireUser("STAFF");
  if (!can(u, perm)) redirect("/admin?denied=" + encodeURIComponent(perm));
  return u;
}
