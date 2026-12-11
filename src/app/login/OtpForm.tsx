"use client";
import { useActionState } from "react";
import { otpAction, type OtpState } from "./actions";

export function OtpForm() {
  const [state, action, pending] = useActionState<OtpState, FormData>(otpAction, { step: "mobile" });
  return (
    <form action={action} className="flex flex-col gap-4">
      {state.step === "mobile" ? (
        <div>
          <label htmlFor="mobile" className="label">Mobile number</label>
          <div className="flex items-center gap-2">
            <span className="h-11 px-3 rounded-lg border border-line bg-surface flex items-center">+91</span>
            <input id="mobile" name="mobile" inputMode="numeric" autoComplete="tel-national" maxLength={10} required className="input" placeholder="98765 43210" />
          </div>
        </div>
      ) : (
        <div>
          <label htmlFor="code" className="label">Code sent to +91 {state.mobile}</label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus className="input tracking-[.4em] text-lg" />
          {state.hint && <p className="text-sm text-muted mt-2">{state.hint}</p>}
        </div>
      )}
      {state.error && <p role="alert" className="text-sm text-loss">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Please wait…" : state.step === "mobile" ? "Get code" : "Verify and continue"}</button>
    </form>
  );
}
