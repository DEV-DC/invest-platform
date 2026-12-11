import Link from "next/link";
import { Logo } from "@/components/Logo";
import { OtpForm } from "./OtpForm";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="min-h-dvh bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-sm card p-7 flex flex-col gap-6">
        <Logo />
        <div><h1 className="text-2xl font-extrabold">Log in or sign up</h1><p className="text-muted mt-1">One code to your mobile. No password to remember.</p></div>
        <OtpForm />
        <p className="text-sm text-muted">Partner or team member with a password? <Link href="/admin/login" className="text-primary font-semibold">Sign in here</Link></p>
      </div>
    </div>
  );
}
