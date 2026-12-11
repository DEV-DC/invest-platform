"use client";
import { useActionState } from "react";
import type { Field } from "@/lib/resources";

type Opt = { value: string; label: string };

export function RecordForm({ fields, values, options, action, readOnly }: { fields: Field[]; values: Record<string, unknown>; options: Record<string, Opt[]>; action: (s: { error?: string }, f: FormData) => Promise<{ error?: string }>; readOnly: boolean }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="card p-5 sm:p-7 grid gap-5 grid-cols-1 md:grid-cols-2">
      {fields.map((f) => {
        const v = values[f.name];
        const id = `f-${f.name}`;
        const dis = readOnly || f.readOnly;
        const wide = f.type === "textarea" || f.type === "json" || f.type === "tags";
        return (
          <div key={f.name} className={wide ? "md:col-span-2" : ""}>
            {f.type === "bool" ? (
              <label htmlFor={id} className="flex items-center gap-3 h-11 mt-6 cursor-pointer">
                <input id={id} name={f.name} type="checkbox" defaultChecked={Boolean(v ?? true)} disabled={dis} className="w-5 h-5 accent-[var(--primary)]" />
                <span className="font-medium">{f.label}</span>
              </label>
            ) : (
              <>
                <label htmlFor={id} className="label">{f.label}{f.required && <span className="text-loss"> *</span>}</label>
                {f.type === "textarea" ? (
                  <textarea id={id} name={f.name} defaultValue={(v as string) ?? ""} disabled={dis} rows={5} className="input h-auto py-2.5" />
                ) : f.type === "json" ? (
                  <textarea id={id} name={f.name} defaultValue={v == null ? "" : JSON.stringify(v, null, 2)} disabled={dis} rows={8} className="input h-auto py-2.5 font-mono text-sm" />
                ) : f.type === "select" ? (
                  <select id={id} name={f.name} defaultValue={(v as string) ?? f.options?.[0]} disabled={dis} className="input">
                    {f.options?.map((o) => <option key={o} value={o}>{o.replaceAll("_", " ").toLowerCase()}</option>)}
                  </select>
                ) : f.type === "relation" ? (
                  <select id={id} name={f.name} defaultValue={(v as string) ?? ""} disabled={dis} className="input">
                    <option value="">None</option>
                    {options[f.name]?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : f.type === "tags" ? (
                  <input id={id} name={f.name} defaultValue={Array.isArray(v) ? v.join(", ") : ""} disabled={dis} className="input" />
                ) : f.type === "date" ? (
                  <input id={id} defaultValue={v ? new Date(v as string).toLocaleString("en-IN") : ""} disabled className="input" />
                ) : (
                  <input id={id} name={f.name} type={f.type === "password" ? "password" : f.type === "number" || f.type === "money" ? "number" : "text"} step={f.type === "money" ? "0.01" : f.type === "number" ? "any" : undefined} defaultValue={f.type === "password" ? "" : v == null ? "" : String(v)} disabled={dis} autoComplete={f.type === "password" ? "new-password" : "off"} className="input" />
                )}
              </>
            )}
            {f.help && <p className="text-xs text-muted mt-1.5">{f.help}</p>}
          </div>
        );
      })}
      {state.error && <p role="alert" className="md:col-span-2 text-sm text-loss">{state.error}</p>}
      {!readOnly && <div className="md:col-span-2"><button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save"}</button></div>}
    </form>
  );
}
