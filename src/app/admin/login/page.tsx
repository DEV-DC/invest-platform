"use client";
import { useActionState } from "react";
import { staffLogin } from "../../login/actions";

export default function StaffLogin() {
  const [state, action, pending] = useActionState(staffLogin, {} as { error?: string });
  return (
    <div className="min-h-dvh bg-primary-dark flex items-center justify-center p-4">
      <form action={action} className="w-full max-w-sm card p-7 flex flex-col gap-4">
        <h1 className="text-2xl font-extrabold">Team sign in</h1>
        <div><label htmlFor="email" className="label">Email</label><input id="email" name="email" type="email" autoComplete="username" required className="input" /></div>
        <div><label htmlFor="password" className="label">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required className="input" /></div>
        {state.error && <p role="alert" className="text-sm text-loss">{state.error}</p>}
        <button className="btn-primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}
