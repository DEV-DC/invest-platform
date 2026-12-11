"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";

const mobileSchema = z.string().regex(/^[6-9]\d{9}$/, "Enter a 10 digit Indian mobile number");

export type OtpState = { step: "mobile" | "code"; mobile?: string; error?: string; hint?: string };

export async function otpAction(prev: OtpState, form: FormData): Promise<OtpState> {
  if (prev.step === "mobile") {
    const m = mobileSchema.safeParse(String(form.get("mobile") || "").replace(/\D/g, "").slice(-10));
    if (!m.success) return { step: "mobile", error: m.error.issues[0].message };
    const recent = await db.otpCode.count({ where: { mobile: m.data, createdAt: { gt: new Date(Date.now() - 10 * 60_000) } } });
    if (recent >= 5) return { step: "mobile", error: "Too many attempts. Try again in 10 minutes." };
    const dev = process.env.DEV_OTP;
    const code = dev || String(Math.floor(100000 + Math.random() * 900000));
    await db.otpCode.create({ data: { mobile: m.data, codeHash: await bcrypt.hash(code, 8), expiresAt: new Date(Date.now() + 5 * 60_000) } });
    // TODO: send `code` by SMS / WhatsApp through your provider (MSG91, Gupshup, Twilio).
    return { step: "code", mobile: m.data, hint: dev ? `Development mode: use ${dev}` : undefined };
  }
  const mobile = String(prev.mobile);
  const code = String(form.get("code") || "").trim();
  const otp = await db.otpCode.findFirst({ where: { mobile, used: false, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  if (!otp || !(await bcrypt.compare(code, otp.codeHash))) return { ...prev, error: "That code is not right or has expired." };
  await db.otpCode.update({ where: { id: otp.id }, data: { used: true } });
  let user = await db.user.findUnique({ where: { mobile } });
  if (!user) user = await db.user.create({ data: { mobile, name: "New investor", kind: "INVESTOR", kycStatus: "NOT_STARTED" } });
  if (!user.active) return { ...prev, error: "This account is disabled. Contact support." };
  if (user.kind === "STAFF") return { ...prev, error: "Team members sign in at /admin/login." };
  await createSession({ uid: user.id, kind: user.kind });
  redirect(user.kind === "PARTNER" ? "/partner" : "/app");
}

export async function staffLogin(_: { error?: string }, form: FormData) {
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.kind === "INVESTOR" || !user.passwordHash || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Email or password is wrong." };
  }
  await createSession({ uid: user.id, kind: user.kind });
  redirect(user.kind === "PARTNER" ? "/partner" : "/admin");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
